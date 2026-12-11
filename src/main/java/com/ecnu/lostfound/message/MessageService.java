package com.ecnu.lostfound.message;

import com.ecnu.lostfound.domain.entity.ClaimRequest;
import com.ecnu.lostfound.domain.entity.Message;
import com.ecnu.lostfound.domain.entity.User;
import com.ecnu.lostfound.domain.enums.ClaimStatus;
import com.ecnu.lostfound.domain.enums.MessageType;
import com.ecnu.lostfound.file.ImageStorageService;
import com.ecnu.lostfound.message.dto.ConversationResponse;
import com.ecnu.lostfound.message.dto.MessageResponse;
import com.ecnu.lostfound.message.dto.SystemNotificationResponse;
import com.ecnu.lostfound.repository.ClaimRequestRepository;
import com.ecnu.lostfound.repository.MessageRepository;
import com.ecnu.lostfound.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MessageService {

    private final MessageRepository messageRepository;
    private final ClaimRequestRepository claimRepository;
    private final ImageStorageService imageStorageService;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<ConversationResponse> getConversations(String username) {
        User currentUser = getUser(username);
        List<ClaimRequest> claims = new ArrayList<>();
        claims.addAll(
                claimRepository.findByClaimantIdAndStatusOrderByCreatedAtDesc(
                        currentUser.getId(),
                        ClaimStatus.APPROVED
                )
        );
        claims.addAll(
                claimRepository.findByFoundItemUserIdAndStatusOrderByCreatedAtDesc(
                        currentUser.getId(),
                        ClaimStatus.APPROVED
                )
        );

        return claims.stream()
                .map(claim -> toConversation(claim, currentUser))
                .sorted(
                        Comparator.comparing(
                                ConversationResponse::latestMessageAt,
                                Comparator.nullsLast(Comparator.reverseOrder())
                        )
                )
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MessageResponse> getMessages(Long claimId, String username) {
        ClaimRequest claim = getConversationClaim(claimId, username);
        return messageRepository
                .findByClaimRequestIdAndMessageTypeNotOrderByCreatedAtAsc(
                        claim.getId(),
                        MessageType.SYSTEM
                )
                .stream()
                .map(MessageResponse::from)
                .toList();
    }

    @Transactional
    public MessageResponse send(
            Long claimId,
            String content,
            String username
    ) {
        User sender = getUser(username);
        ClaimRequest claim = getApprovedConversation(claimId, username);
        User receiver = sender.getId().equals(claim.getClaimant().getId())
                ? claim.getFoundItem().getUser()
                : claim.getClaimant();

        Message message = Message.create(
                claim,
                sender,
                receiver,
                content.trim(),
                MessageType.TEXT
        );
        return MessageResponse.from(messageRepository.save(message));
    }

    @Transactional
    public MessageResponse sendImage(
            Long claimId,
            MultipartFile image,
            String username
    ) {
        User sender = getUser(username);
        ClaimRequest claim = getApprovedConversation(claimId, username);
        if (image == null || image.isEmpty()) {
            throw new IllegalArgumentException("请选择要发送的图片");
        }

        String imageUrl = imageStorageService.store(image);
        try {
            User receiver = sender.getId().equals(claim.getClaimant().getId())
                    ? claim.getFoundItem().getUser()
                    : claim.getClaimant();
            Message message = Message.createImage(
                    claim,
                    sender,
                    receiver,
                    imageUrl
            );
            return MessageResponse.from(messageRepository.save(message));
        } catch (RuntimeException exception) {
            imageStorageService.delete(imageUrl);
            throw exception;
        }
    }

    @Transactional
    public void markRead(Long claimId, String username) {
        User receiver = getUser(username);
        ClaimRequest claim = getConversationClaim(claimId, username);
        List<Message> unreadMessages =
                messageRepository
                        .findByClaimRequestIdAndReceiverIdAndMessageTypeNotAndReadAtIsNull(
                        claim.getId(),
                        receiver.getId(),
                        MessageType.SYSTEM
                );
        if (unreadMessages.isEmpty()) {
            return;
        }

        LocalDateTime readAt = LocalDateTime.now();
        unreadMessages.forEach(message -> message.setReadAt(readAt));
        messageRepository.saveAll(unreadMessages);
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(String username) {
        User receiver = getUser(username);
        return messageRepository.countUnreadForReceiver(receiver.getId());
    }

    @Transactional(readOnly = true)
    public List<SystemNotificationResponse> getSystemNotifications(
            String username
    ) {
        User receiver = getUser(username);
        return messageRepository
                .findByReceiverIdAndMessageTypeOrderByCreatedAtAsc(
                        receiver.getId(),
                        MessageType.SYSTEM
                )
                .stream()
                .map(SystemNotificationResponse::from)
                .toList();
    }

    @Transactional
    public void markSystemNotificationsRead(String username) {
        User receiver = getUser(username);
        List<Message> unread = messageRepository
                .findByReceiverIdAndMessageTypeAndReadAtIsNull(
                        receiver.getId(),
                        MessageType.SYSTEM
                );
        if (unread.isEmpty()) {
            return;
        }

        LocalDateTime readAt = LocalDateTime.now();
        unread.forEach(message -> message.setReadAt(readAt));
        messageRepository.saveAll(unread);
    }

    private ConversationResponse toConversation(
            ClaimRequest claim,
            User currentUser
    ) {
        User otherUser = currentUser.getId().equals(claim.getClaimant().getId())
                ? claim.getFoundItem().getUser()
                : claim.getClaimant();
        Message latestMessage = messageRepository
                .findTopByClaimRequestIdAndMessageTypeNotOrderByCreatedAtDesc(
                        claim.getId(),
                        MessageType.SYSTEM
                )
                .orElse(null);
        long unreadCount = messageRepository
                .countByClaimRequestIdAndReceiverIdAndMessageTypeNotAndReadAtIsNull(
                        claim.getId(),
                        currentUser.getId(),
                        MessageType.SYSTEM
                );

        return new ConversationResponse(
                claim.getId(),
                claim.getFoundItem().getId(),
                claim.getFoundItem().getTitle(),
                claim.getFoundItem().getImageUrl(),
                otherUser.getId(),
                otherUser.getUsername(),
                otherUser.getAvatarUrl(),
                latestMessage == null
                        ? "认领已通过，可以开始沟通"
                        : latestMessage.getMessageType() == MessageType.IMAGE
                                ? "[图片]"
                                : latestMessage.getContent(),
                latestMessage == null
                        ? claim.getReviewedAt()
                        : latestMessage.getCreatedAt(),
                unreadCount,
                claim.getStatus()
        );
    }

    private ClaimRequest getConversationClaim(Long claimId, String username) {
        ClaimRequest claim = claimRepository.findById(claimId)
                .orElseThrow(() -> new IllegalArgumentException("认领申请不存在"));
        boolean participant =
                claim.getClaimant().getEmail().equals(username)
                        || claim.getFoundItem().getUser().getEmail().equals(username);
        if (!participant) {
            throw new IllegalArgumentException("无权查看该会话");
        }
        return claim;
    }

    private ClaimRequest getApprovedConversation(Long claimId, String username) {
        ClaimRequest claim = getConversationClaim(claimId, username);
        if (claim.getStatus() != ClaimStatus.APPROVED) {
            throw new IllegalArgumentException("认领通过后才能发送站内消息");
        }
        return claim;
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("用户不存在"));
    }
}
