package com.ecnu.lostfound.claim;

import com.ecnu.lostfound.claim.dto.ClaimAnswerRequest;
import com.ecnu.lostfound.claim.dto.ClaimCreateRequest;
import com.ecnu.lostfound.claim.dto.ClaimQuestionResponse;
import com.ecnu.lostfound.claim.dto.ClaimResponse;
import com.ecnu.lostfound.domain.entity.ClaimAnswer;
import com.ecnu.lostfound.domain.entity.ClaimRequest;
import com.ecnu.lostfound.domain.entity.Item;
import com.ecnu.lostfound.domain.entity.ItemQuestion;
import com.ecnu.lostfound.domain.entity.Message;
import com.ecnu.lostfound.domain.entity.User;
import com.ecnu.lostfound.domain.enums.ClaimStatus;
import com.ecnu.lostfound.domain.enums.ItemStatus;
import com.ecnu.lostfound.domain.enums.ItemType;
import com.ecnu.lostfound.domain.enums.MessageType;
import com.ecnu.lostfound.repository.ClaimRequestRepository;
import com.ecnu.lostfound.repository.ItemQuestionRepository;
import com.ecnu.lostfound.repository.ItemRepository;
import com.ecnu.lostfound.repository.MessageRepository;
import com.ecnu.lostfound.repository.UserRepository;
import com.ecnu.lostfound.realtime.RealtimeEventService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ClaimService {

    private final ClaimRequestRepository claimRepository;
    private final ItemRepository itemRepository;
    private final ItemQuestionRepository questionRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final RealtimeEventService realtimeEventService;

    @Transactional(readOnly = true)
    public List<ClaimQuestionResponse> getClaimQuestions(
            Long itemId,
            String username
    ) {
        Item item = getItem(itemId);
        User user = getUser(username);
        validateClaimable(item, user);
        return questionRepository.findByItemIdOrderByIdAsc(itemId)
                .stream()
                .map(ClaimQuestionResponse::from)
                .toList();
    }

    @Transactional
    public ClaimResponse create(
            Long itemId,
            ClaimCreateRequest request,
            String username
    ) {
        Item item = getItem(itemId);
        User claimant = getUser(username);
        validateClaimable(item, claimant);

        long activeClaimCount = claimRepository
                .countByItemAndClaimantAndStatusIn(
                        itemId,
                        claimant.getId(),
                        EnumSet.of(ClaimStatus.PENDING, ClaimStatus.APPROVED)
                );
        if (activeClaimCount > 0) {
            throw new IllegalArgumentException(
                    "该物品已有待审核或已通过的认领申请"
            );
        }

        long attemptCount = claimRepository
                .countByItemAndClaimant(itemId, claimant.getId());
        if (attemptCount >= 3) {
            throw new IllegalArgumentException(
                    "同一物品最多提交 3 次认领申请"
            );
        }

        List<ItemQuestion> questions =
                questionRepository.findByItemIdOrderByIdAsc(itemId);
        Map<Long, String> answerMap = validateAnswers(questions, request.answers());

        ClaimRequest claim = ClaimRequest.create(
                item,
                claimant,
                trimToNull(request.note())
        );
        for (ItemQuestion question : questions) {
            ClaimAnswer answer = ClaimAnswer.create(
                    question,
                    answerMap.get(question.getId())
            );
            answer.setClaimRequest(claim);
            claim.getAnswers().add(answer);
        }

        item.setStatus(ItemStatus.CLAIMING);
        itemRepository.save(item);
        ClaimRequest saved = claimRepository.save(claim);
        saveSystemMessage(
                saved,
                claimant,
                item.getUser(),
                "有一条新的认领申请"
        );
        return ClaimResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<ClaimResponse> getMine(String username) {
        User claimant = getUser(username);
        return claimRepository.findByClaimantIdOrderByCreatedAtDesc(claimant.getId())
                .stream()
                .map(ClaimResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ClaimResponse> getReceived(String username) {
        User owner = getUser(username);
        return claimRepository.findByFoundItemUserIdOrderByCreatedAtDesc(owner.getId())
                .stream()
                .map(ClaimResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ClaimResponse getDetail(Long claimId, String username) {
        ClaimRequest claim = getClaim(claimId);
        validateParticipant(claim, username);
        boolean claimant = claim.getClaimant().getEmail().equals(username);
        int attemptCount = claimant
                ? (int) claimRepository.countByItemAndClaimant(
                        claim.getFoundItem().getId(),
                        claim.getClaimant().getId()
                )
                : 0;
        boolean canRetry = claimant
                && (claim.getStatus() == ClaimStatus.REJECTED
                        || claim.getStatus() == ClaimStatus.CANCELLED)
                && attemptCount < 3;
        return ClaimResponse.from(claim, attemptCount, canRetry);
    }

    @Transactional
    public ClaimResponse update(
            Long claimId,
            ClaimCreateRequest request,
            String username
    ) {
        ClaimRequest claim = getClaim(claimId);
        if (!claim.getClaimant().getEmail().equals(username)) {
            throw new IllegalArgumentException("只能修改自己的认领申请");
        }
        if (claim.getStatus() != ClaimStatus.PENDING) {
            throw new IllegalArgumentException("只有等待审核的认领申请可以修改");
        }

        List<ItemQuestion> questions =
                questionRepository.findByItemIdOrderByIdAsc(
                        claim.getFoundItem().getId()
                );
        Map<Long, String> answerMap = validateAnswers(
                questions,
                request.answers()
        );
        Map<Long, ClaimAnswer> existingAnswers = new HashMap<>();
        for (ClaimAnswer answer : claim.getAnswers()) {
            existingAnswers.put(answer.getItemQuestion().getId(), answer);
        }

        claim.getAnswers().removeIf(answer ->
                !answerMap.containsKey(answer.getItemQuestion().getId())
        );
        for (ItemQuestion question : questions) {
            ClaimAnswer answer = existingAnswers.get(question.getId());
            if (answer == null) {
                answer = ClaimAnswer.create(question, answerMap.get(question.getId()));
                answer.setClaimRequest(claim);
                claim.getAnswers().add(answer);
            } else {
                answer.setAnswerText(answerMap.get(question.getId()));
            }
        }
        claim.setNote(trimToNull(request.note()));
        ClaimRequest saved = claimRepository.save(claim);
        saveSystemMessage(
                saved,
                claim.getClaimant(),
                claim.getFoundItem().getUser(),
                "认领申请已更新"
        );
        return ClaimResponse.from(saved);
    }

    @Transactional
    public ClaimResponse approve(Long claimId, String username) {
        ClaimRequest claim = getClaim(claimId);
        Item item = claim.getFoundItem();
        requireOwner(item, username);
        requirePending(claim);

        claim.setStatus(ClaimStatus.APPROVED);
        claim.setReviewedAt(LocalDateTime.now());

        for (ClaimRequest other : claimRepository.findByFoundItemIdAndStatus(
                item.getId(),
                ClaimStatus.PENDING
        )) {
            if (!other.getId().equals(claim.getId())) {
                other.setStatus(ClaimStatus.REJECTED);
                other.setReviewedAt(LocalDateTime.now());
                other.setRejectReason("其他认领申请已通过");
                saveSystemMessage(
                        other,
                        item.getUser(),
                        other.getClaimant(),
                        "认领申请未通过"
                );
            }
        }

        item.setStatus(ItemStatus.RESOLVED);
        itemRepository.save(item);
        ClaimRequest saved = claimRepository.save(claim);
        saveSystemMessage(
                saved,
                item.getUser(),
                saved.getClaimant(),
                "认领申请已通过，现在可以通过站内消息沟通归还方式。"
        );
        return ClaimResponse.from(saved);
    }

    @Transactional
    public ClaimResponse reject(
            Long claimId,
            String reason,
            String username
    ) {
        ClaimRequest claim = getClaim(claimId);
        Item item = claim.getFoundItem();
        requireOwner(item, username);
        requirePending(claim);

        claim.setStatus(ClaimStatus.REJECTED);
        claim.setReviewedAt(LocalDateTime.now());
        claim.setRejectReason(
                StringUtils.hasText(reason)
                        ? reason.trim()
                        : "发布者拒绝了认领申请"
        );
        ClaimRequest saved = claimRepository.save(claim);
        restoreItemIfNoPendingClaims(item);
        saveSystemMessage(
                saved,
                item.getUser(),
                claim.getClaimant(),
                "认领申请未通过"
        );
        return ClaimResponse.from(saved);
    }

    @Transactional
    public ClaimResponse cancel(Long claimId, String username) {
        ClaimRequest claim = getClaim(claimId);
        if (!claim.getClaimant().getEmail().equals(username)) {
            throw new IllegalArgumentException("只能取消自己的认领申请");
        }
        requirePending(claim);

        claim.setStatus(ClaimStatus.CANCELLED);
        claim.setReviewedAt(LocalDateTime.now());
        ClaimRequest saved = claimRepository.save(claim);
        restoreItemIfNoPendingClaims(claim.getFoundItem());
        saveSystemMessage(
                saved,
                claim.getClaimant(),
                claim.getFoundItem().getUser(),
                "认领申请已取消"
        );
        return ClaimResponse.from(saved);
    }

    private void restoreItemIfNoPendingClaims(Item item) {
        long pendingCount = claimRepository.countByFoundItemIdAndStatus(
                item.getId(),
                ClaimStatus.PENDING
        );
        if (pendingCount == 0 && item.getStatus() == ItemStatus.CLAIMING) {
            item.setStatus(ItemStatus.OPEN);
            itemRepository.save(item);
        }
    }

    private void validateClaimable(Item item, User claimant) {
        if (item.getType() != ItemType.FOUND) {
            throw new IllegalArgumentException("只有招领信息可以申请认领");
        }
        if (item.getStatus() != ItemStatus.OPEN
                && item.getStatus() != ItemStatus.CLAIMING) {
            throw new IllegalArgumentException("该物品当前不能申请认领");
        }
        if (claimRepository.existsByFoundItemIdAndStatus(
                item.getId(),
                ClaimStatus.APPROVED
        )) {
            throw new IllegalArgumentException("该物品已确认归属，不能继续申请认领");
        }
        if (item.getUser().getId().equals(claimant.getId())) {
            throw new IllegalArgumentException("不能认领自己发布的物品");
        }
    }

    private Map<Long, String> validateAnswers(
            List<ItemQuestion> questions,
            List<ClaimAnswerRequest> answers
    ) {
        Map<Long, String> answerMap = new HashMap<>();
        for (ClaimAnswerRequest answer : answers) {
            if (answerMap.put(answer.questionId(), answer.answerText().trim()) != null) {
                throw new IllegalArgumentException("不能重复回答同一个问题");
            }
        }

        for (ItemQuestion question : questions) {
            if (!answerMap.containsKey(question.getId())) {
                throw new IllegalArgumentException("请回答所有验证问题");
            }
        }
        if (answerMap.size() != questions.size()) {
            throw new IllegalArgumentException("提交了不属于该物品的验证问题");
        }
        return answerMap;
    }

    private void validateParticipant(ClaimRequest claim, String username) {
        boolean participant =
                claim.getClaimant().getEmail().equals(username)
                        || claim.getFoundItem().getUser().getEmail().equals(username);
        if (!participant) {
            throw new IllegalArgumentException("无权查看该认领申请");
        }
    }

    private void requireOwner(Item item, String username) {
        if (!item.getUser().getEmail().equals(username)) {
            throw new IllegalArgumentException("只有招领发布者可以审核申请");
        }
    }

    private void requirePending(ClaimRequest claim) {
        if (claim.getStatus() != ClaimStatus.PENDING) {
            throw new IllegalArgumentException("该认领申请已经处理");
        }
    }

    private ClaimRequest getClaim(Long claimId) {
        return claimRepository.findById(claimId)
                .orElseThrow(() -> new IllegalArgumentException("认领申请不存在"));
    }

    private Item getItem(Long itemId) {
        return itemRepository.findById(itemId)
                .orElseThrow(() -> new IllegalArgumentException("物品不存在"));
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("用户不存在"));
    }

    private Message saveSystemMessage(
            ClaimRequest claim,
            User sender,
            User receiver,
            String content
    ) {
        Message message = messageRepository.save(Message.create(
                claim,
                sender,
                receiver,
                content,
                MessageType.SYSTEM
        ));
        realtimeEventService.publish(
                receiver.getId(),
                "system-notification",
                Map.of(
                        "claimId", claim.getId(),
                        "messageId", message.getId()
                )
        );
        return message;
    }

    private String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
