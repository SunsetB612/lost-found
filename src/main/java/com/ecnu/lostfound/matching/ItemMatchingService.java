package com.ecnu.lostfound.matching;

import com.ecnu.lostfound.domain.entity.Item;
import com.ecnu.lostfound.domain.entity.ItemMatch;
import com.ecnu.lostfound.domain.entity.MatchNotification;
import com.ecnu.lostfound.domain.entity.User;
import com.ecnu.lostfound.domain.enums.ItemStatus;
import com.ecnu.lostfound.domain.enums.ItemType;
import com.ecnu.lostfound.item.dto.ItemResponse;
import com.ecnu.lostfound.matching.dto.MatchCandidateResponse;
import com.ecnu.lostfound.matching.dto.MatchGroupResponse;
import com.ecnu.lostfound.matching.dto.MatchUpdateNotificationResponse;
import com.ecnu.lostfound.repository.ItemMatchRepository;
import com.ecnu.lostfound.repository.ItemRepository;
import com.ecnu.lostfound.repository.MatchNotificationRepository;
import com.ecnu.lostfound.repository.UserRepository;
import com.ecnu.lostfound.realtime.RealtimeEventService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ItemMatchingService {

    private static final int MIN_SCORE = 65;
    private static final int HIGH_SCORE = 80;
    private static final int MAX_CANDIDATES = 5;
    private static final int MATCH_WINDOW_DAYS = 30;
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private final ItemRepository itemRepository;
    private final ItemMatchRepository matchRepository;
    private final MatchNotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final RealtimeEventService realtimeEventService;

    @Transactional
    public void recomputeForItem(Item item) {
        Map<MatchPair, MatchReadState> previousStates = new HashMap<>();
        for (ItemMatch existing : matchRepository
                .findByLostItemIdOrFoundItemIdOrderByTotalScoreDesc(
                        item.getId(),
                        item.getId()
                )) {
            previousStates.put(
                    new MatchPair(
                            existing.getLostItem().getId(),
                            existing.getFoundItem().getId()
                    ),
                    new MatchReadState(
                            existing.getLostOwnerSeenAt(),
                            existing.getFoundOwnerSeenAt(),
                            existing.getLostOwnerDismissedAt(),
                            existing.getFoundOwnerDismissedAt()
                    )
            );
        }

        matchRepository.deleteAllForItem(item.getId());
        if (item.getStatus() != ItemStatus.OPEN) {
            return;
        }

        ItemType candidateType = item.getType() == ItemType.LOST
                ? ItemType.FOUND
                : ItemType.LOST;
        List<ScoredCandidate> scoredCandidates = itemRepository
                .findByTypeAndStatusOrderByCreatedAtDesc(
                        candidateType,
                        ItemStatus.OPEN
                )
                .stream()
                .filter(candidate ->
                        !candidate.getUser().getId().equals(item.getUser().getId()))
                .filter(candidate ->
                        Math.abs(Duration.between(
                                item.getEventTime(),
                                candidate.getEventTime()
                        ).toDays()) <= MATCH_WINDOW_DAYS)
                .filter(candidate ->
                        item.getCategory().equals(candidate.getCategory()))
                .map(candidate -> score(item, candidate))
                .filter(candidate -> candidate.score() >= MIN_SCORE)
                .sorted(Comparator
                        .comparingInt(ScoredCandidate::score)
                        .reversed()
                        .thenComparingLong(ScoredCandidate::timeDistanceMinutes))
                .limit(MAX_CANDIDATES)
                .toList();

        if (scoredCandidates.isEmpty()) {
            return;
        }

        List<ItemMatch> savedMatches = new ArrayList<>();
        for (ScoredCandidate candidate : scoredCandidates) {
            Item lostItem = item.getType() == ItemType.LOST
                    ? item
                    : candidate.item();
            Item foundItem = item.getType() == ItemType.FOUND
                    ? item
                    : candidate.item();
            ItemMatch match = ItemMatch.create(
                    lostItem,
                    foundItem,
                    BigDecimal.valueOf(candidate.score())
                            .setScale(2, RoundingMode.HALF_UP),
                    writeScoreDetail(candidate)
            );
            MatchReadState previousState = previousStates.get(
                    new MatchPair(lostItem.getId(), foundItem.getId())
            );
            if (previousState != null) {
                match.setLostOwnerSeenAt(previousState.lostOwnerSeenAt());
                match.setFoundOwnerSeenAt(previousState.foundOwnerSeenAt());
                match.setLostOwnerDismissedAt(previousState.lostOwnerDismissedAt());
                match.setFoundOwnerDismissedAt(previousState.foundOwnerDismissedAt());
            }
            savedMatches.add(matchRepository.save(match));
        }

        for (ItemMatch match : savedMatches) {
            if (match.getTotalScore().intValue() < HIGH_SCORE) {
                continue;
            }
            MatchPair pair = new MatchPair(
                    match.getLostItem().getId(),
                    match.getFoundItem().getId()
            );
            if (previousStates.containsKey(pair)) {
                continue;
            }
            publishAfterCommit(
                    match.getLostItem().getUser().getId(),
                    "match-created",
                    Map.of("matchId", match.getId())
            );
            publishAfterCommit(
                    match.getFoundItem().getUser().getId(),
                    "match-created",
                    Map.of("matchId", match.getId())
            );
        }
    }

    @Transactional
    public void removeForItem(Item item, Long actorUserId) {
        Long itemId = item.getId();
        Set<Long> affectedUserIds = new HashSet<>();
        for (ItemMatch match : matchRepository
                .findByLostItemIdOrFoundItemIdOrderByTotalScoreDesc(
                        itemId,
                        itemId
                )) {
            Long lostOwnerId = match.getLostItem().getUser().getId();
            Long foundOwnerId = match.getFoundItem().getUser().getId();
            if (!lostOwnerId.equals(actorUserId)
                    && match.getLostOwnerDismissedAt() == null) {
                affectedUserIds.add(lostOwnerId);
            }
            if (!foundOwnerId.equals(actorUserId)
                    && match.getFoundOwnerDismissedAt() == null) {
                affectedUserIds.add(foundOwnerId);
            }
        }

        matchRepository.deleteAllForItem(itemId);
        String content = item.getTitle()
                + (item.getStatus() == ItemStatus.RESOLVED
                        ? "已结束，相关匹配线索已更新"
                        : "已关闭，相关匹配线索已更新");
        affectedUserIds.forEach(userId -> {
            User recipient = userRepository.findById(userId)
                    .orElseThrow(() -> new IllegalArgumentException("用户不存在"));
            notificationRepository.save(
                    MatchNotification.create(recipient, itemId, content)
            );
                publishAfterCommit(
                        userId,
                        "match-removed",
                        Map.of("itemId", itemId)
            );
        });
    }

    @Transactional(readOnly = true)
    public List<MatchGroupResponse> getGroups(
            String email,
            Long ownItemId
    ) {
        User user = getUser(email);
        Map<Long, List<MatchCandidateResponse>> grouped = new LinkedHashMap<>();
        Map<Long, Item> ownItems = new HashMap<>();

        for (ItemMatch match : matchRepository.findAllForUser(user.getId())) {
            MatchView view = resolveView(match, user.getId());
            if (view == null || view.dismissed()
                    || view.ownItem().getStatus() != ItemStatus.OPEN
                    || view.candidateItem().getStatus() != ItemStatus.OPEN) {
                continue;
            }
            if (ownItemId != null && !ownItemId.equals(view.ownItem().getId())) {
                continue;
            }

            ownItems.putIfAbsent(view.ownItem().getId(), view.ownItem());
            grouped.computeIfAbsent(view.ownItem().getId(), ignored -> new ArrayList<>())
                    .add(toCandidateResponse(match, view.candidateItem()));
        }

        return grouped.entrySet().stream()
                .map(entry -> {
                    Item ownItem = ownItems.get(entry.getKey());
                    List<MatchCandidateResponse> candidates = entry.getValue()
                            .stream()
                            .sorted(Comparator.comparingInt(
                                    MatchCandidateResponse::score
                            ).reversed())
                            .limit(MAX_CANDIDATES)
                            .toList();
                    return new MatchGroupResponse(
                            ownItem.getId(),
                            ownItem.getTitle(),
                            ownItem.getType(),
                            ownItem.getImageUrl(),
                            candidates
                    );
                })
                .sorted(Comparator.comparingInt(
                        (MatchGroupResponse group) -> group.candidates()
                                .get(0)
                                .score()
                ).reversed())
                .toList();
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(String email) {
        User user = getUser(email);
        long unreadMatches = matchRepository.findAllForUser(user.getId())
                .stream()
                .filter(match -> match.getTotalScore().intValue() >= HIGH_SCORE)
                .filter(match -> isUnread(match, user.getId()))
                .count();
        return unreadMatches
                + notificationRepository.countByRecipientIdAndReadAtIsNull(
                        user.getId()
                );
    }

    @Transactional(readOnly = true)
    public List<MatchUpdateNotificationResponse> getUpdateNotifications(
            String email
    ) {
        User user = getUser(email);
        return notificationRepository
                .findByRecipientIdAndReadAtIsNullOrderByCreatedAtDesc(
                        user.getId()
                )
                .stream()
                .limit(10)
                .map(MatchUpdateNotificationResponse::from)
                .toList();
    }

    @Transactional
    public void markVisibleMatchesRead(String email) {
        User user = getUser(email);
        LocalDateTime now = LocalDateTime.now();
        List<ItemMatch> unread = matchRepository.findAllForUser(user.getId())
                .stream()
                .filter(match -> isUnread(match, user.getId()))
                .toList();
        List<MatchNotification> unreadNotifications =
                notificationRepository
                        .findByRecipientIdAndReadAtIsNull(user.getId());
        if (unread.isEmpty() && unreadNotifications.isEmpty()) {
            return;
        }

        for (ItemMatch match : unread) {
            markSeen(match, user.getId(), now);
        }
        matchRepository.saveAll(unread);
        unreadNotifications.forEach(notification ->
                notification.setReadAt(now)
        );
        notificationRepository.saveAll(unreadNotifications);
        publishAfterCommit(
                user.getId(),
                "match-updated",
                Map.of("read", true)
        );
    }

    @Transactional
    public void dismiss(Long matchId, String email) {
        User user = getUser(email);
        ItemMatch match = matchRepository.findById(matchId)
                .orElseThrow(() -> new IllegalArgumentException("匹配记录不存在"));
        MatchView view = resolveView(match, user.getId());
        if (view == null) {
            throw new IllegalArgumentException("无权操作该匹配记录");
        }

        LocalDateTime now = LocalDateTime.now();
        if (user.getId().equals(match.getLostItem().getUser().getId())) {
            match.setLostOwnerDismissedAt(now);
            match.setLostOwnerSeenAt(now);
        } else {
            match.setFoundOwnerDismissedAt(now);
            match.setFoundOwnerSeenAt(now);
        }
        matchRepository.save(match);
        publishAfterCommit(user.getId(), "match-updated", Map.of("dismissed", true));
    }

    private MatchView resolveView(ItemMatch match, Long userId) {
        if (userId.equals(match.getLostItem().getUser().getId())) {
            return new MatchView(
                    match.getLostItem(),
                    match.getFoundItem(),
                    match.getLostOwnerDismissedAt() != null
            );
        }
        if (userId.equals(match.getFoundItem().getUser().getId())) {
            return new MatchView(
                    match.getFoundItem(),
                    match.getLostItem(),
                    match.getFoundOwnerDismissedAt() != null
            );
        }
        return null;
    }

    private boolean isUnread(ItemMatch match, Long userId) {
        MatchView view = resolveView(match, userId);
        if (view == null || view.dismissed()
                || view.ownItem().getStatus() != ItemStatus.OPEN
                || view.candidateItem().getStatus() != ItemStatus.OPEN) {
            return false;
        }
        if (userId.equals(match.getLostItem().getUser().getId())) {
            return match.getLostOwnerSeenAt() == null;
        }
        return match.getFoundOwnerSeenAt() == null;
    }

    private void markSeen(ItemMatch match, Long userId, LocalDateTime seenAt) {
        if (userId.equals(match.getLostItem().getUser().getId())) {
            match.setLostOwnerSeenAt(seenAt);
        } else {
            match.setFoundOwnerSeenAt(seenAt);
        }
    }

    private MatchCandidateResponse toCandidateResponse(
            ItemMatch match,
            Item candidateItem
    ) {
        StoredScoreDetail detail = readScoreDetail(match.getScoreDetail());
        int score = match.getTotalScore().setScale(0, RoundingMode.HALF_UP).intValue();
        return new MatchCandidateResponse(
                match.getId(),
                ItemResponse.from(candidateItem, false),
                score,
                score >= HIGH_SCORE ? "HIGH" : "POSSIBLE",
                detail.reasons()
        );
    }

    private ScoredCandidate score(Item source, Item candidate) {
        int categoryScore = 30;
        int colorScore = scoreColor(source.getColor(), candidate.getColor());
        double locationSimilarity = similarity(
                normalizeLocation(source.getLocation()),
                normalizeLocation(candidate.getLocation())
        );
        int locationScore = (int) Math.round(locationSimilarity * 20);
        long timeDistanceMinutes = Math.abs(Duration.between(
                source.getEventTime(),
                candidate.getEventTime()
        ).toMinutes());
        int timeScore = scoreTime(timeDistanceMinutes);
        double textSimilarity = Math.max(
                similarity(
                        normalizeText(source.getTitle()),
                        normalizeText(candidate.getTitle())
                ),
                similarity(
                        normalizeText(source.getDescription()),
                        normalizeText(candidate.getDescription())
                )
        );
        int textScore = (int) Math.round(textSimilarity * 15);
        int totalScore = Math.min(
                100,
                categoryScore + colorScore + locationScore + timeScore + textScore
        );

        List<String> reasons = new ArrayList<>();
        reasons.add("同类物品");
        if (colorScore >= 16) {
            reasons.add("颜色一致");
        } else if (colorScore > 0) {
            reasons.add("颜色接近");
        }
        if (locationScore >= 14) {
            reasons.add("地点相近");
        }
        if (timeScore >= 11) {
            reasons.add("时间接近");
        }
        if (textScore >= 7) {
            reasons.add("描述相似");
        }

        return new ScoredCandidate(
                candidate,
                totalScore,
                categoryScore,
                colorScore,
                locationScore,
                timeScore,
                textScore,
                List.copyOf(reasons),
                timeDistanceMinutes
        );
    }

    private int scoreColor(String left, String right) {
        String normalizedLeft = normalizeColor(left);
        String normalizedRight = normalizeColor(right);
        if (normalizedLeft.isEmpty() || normalizedRight.isEmpty()) {
            return 0;
        }
        if (normalizedLeft.equals(normalizedRight)) {
            return 20;
        }
        if (normalizedLeft.contains(normalizedRight)
                || normalizedRight.contains(normalizedLeft)) {
            return 14;
        }
        return 0;
    }

    private int scoreTime(long minutes) {
        if (minutes <= 120) {
            return 15;
        }
        if (minutes <= 12 * 60) {
            return 13;
        }
        if (minutes <= 24 * 60) {
            return 11;
        }
        if (minutes <= 3 * 24 * 60) {
            return 8;
        }
        if (minutes <= 7 * 24 * 60) {
            return 5;
        }
        return 2;
    }

    private double similarity(String left, String right) {
        if (left.isEmpty() || right.isEmpty()) {
            return 0;
        }
        if (left.equals(right)) {
            return 1;
        }
        if (left.contains(right) || right.contains(left)) {
            return 0.85;
        }

        Set<String> leftGrams = bigrams(left);
        Set<String> rightGrams = bigrams(right);
        if (leftGrams.isEmpty() || rightGrams.isEmpty()) {
            return 0;
        }

        Set<String> intersection = new HashSet<>(leftGrams);
        intersection.retainAll(rightGrams);
        Set<String> union = new HashSet<>(leftGrams);
        union.addAll(rightGrams);
        return union.isEmpty()
                ? 0
                : (double) intersection.size() / union.size();
    }

    private Set<String> bigrams(String value) {
        if (value.length() < 2) {
            return Set.of(value);
        }
        Set<String> grams = new HashSet<>();
        for (int index = 0; index < value.length() - 1; index++) {
            grams.add(value.substring(index, index + 2));
        }
        return grams;
    }

    private String normalizeText(String value) {
        return value == null
                ? ""
                : value.toLowerCase(Locale.ROOT)
                        .replaceAll("[^\\p{L}\\p{N}]", "");
    }

    private String normalizeLocation(String value) {
        return normalizeText(value)
                .replace("附近", "")
                .replace("周边", "")
                .replace("旁边", "")
                .replace("门口", "");
    }

    private String normalizeColor(String value) {
        return normalizeText(value)
                .replace("色", "");
    }

    private String writeScoreDetail(ScoredCandidate candidate) {
        try {
            return OBJECT_MAPPER.writeValueAsString(new StoredScoreDetail(
                    candidate.categoryScore(),
                    candidate.colorScore(),
                    candidate.locationScore(),
                    candidate.timeScore(),
                    candidate.textScore(),
                    candidate.reasons()
            ));
        } catch (JacksonException exception) {
            throw new IllegalStateException("匹配详情保存失败", exception);
        }
    }

    private StoredScoreDetail readScoreDetail(String value) {
        try {
            return OBJECT_MAPPER.readValue(value, StoredScoreDetail.class);
        } catch (JacksonException exception) {
            return new StoredScoreDetail(0, 0, 0, 0, 0, List.of("同类物品"));
        }
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("用户不存在"));
    }

    private void publishAfterCommit(
            Long userId,
            String eventName,
            Object payload
    ) {
        Runnable publish = () ->
                realtimeEventService.publish(userId, eventName, payload);
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            publish.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        publish.run();
                    }
                }
        );
    }

    private record ScoredCandidate(
            Item item,
            int score,
            int categoryScore,
            int colorScore,
            int locationScore,
            int timeScore,
            int textScore,
            List<String> reasons,
            long timeDistanceMinutes
    ) {
    }

    private record StoredScoreDetail(
            int category,
            int color,
            int location,
            int time,
            int text,
            List<String> reasons
    ) {
    }

    private record MatchView(
            Item ownItem,
            Item candidateItem,
            boolean dismissed
    ) {
    }

    private record MatchPair(Long lostItemId, Long foundItemId) {
    }

    private record MatchReadState(
            LocalDateTime lostOwnerSeenAt,
            LocalDateTime foundOwnerSeenAt,
            LocalDateTime lostOwnerDismissedAt,
            LocalDateTime foundOwnerDismissedAt
    ) {
    }
}
