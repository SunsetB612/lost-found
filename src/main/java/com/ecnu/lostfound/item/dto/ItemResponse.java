package com.ecnu.lostfound.item.dto;

import com.ecnu.lostfound.domain.entity.Item;
import com.ecnu.lostfound.domain.enums.ClaimStatus;
import com.ecnu.lostfound.domain.enums.ItemStatus;
import com.ecnu.lostfound.domain.enums.ItemType;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

public record ItemResponse(
        Long id,
        Long ownerId,
        String ownerUsername,
        String ownerAvatarUrl,
        String title,
        String description,
        ItemType type,
        String category,
        String color,
        String location,
        LocalDateTime eventTime,
        String imageUrl,
        List<String> imageUrls,
        ItemStatus status,
        List<String> questions,
        Long myClaimId,
        ClaimStatus myClaimStatus,
        int myClaimAttemptCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {

    public static ItemResponse from(Item item, boolean includeQuestions) {
        return from(item, includeQuestions, null, null, 0);
    }

    public static ItemResponse from(
            Item item,
            boolean includeQuestions,
            Long myClaimId,
            ClaimStatus myClaimStatus,
            int myClaimAttemptCount
    ) {
        List<String> questions = includeQuestions
                ? item.getQuestions().stream()
                        .sorted(Comparator.comparing(q -> q.getSortOrder() == null
                                ? 0
                                : q.getSortOrder()))
                        .map(q -> q.getQuestionText())
                        .toList()
                : List.of();
        List<String> imageUrls = item.getImages().stream()
                .sorted(Comparator.comparing(image -> image.getSortOrder() == null
                        ? 0
                        : image.getSortOrder()))
                .map(image -> image.getImageUrl())
                .toList();
        if (imageUrls.isEmpty() && item.getImageUrl() != null) {
            imageUrls = List.of(item.getImageUrl());
        }

        return new ItemResponse(
                item.getId(),
                item.getUser().getId(),
                item.getUser().getUsername(),
                item.getUser().getAvatarUrl(),
                item.getTitle(),
                item.getDescription(),
                item.getType(),
                item.getCategory(),
                item.getColor(),
                item.getLocation(),
                item.getEventTime(),
                item.getImageUrl(),
                imageUrls,
                item.getStatus(),
                questions,
                myClaimId,
                myClaimStatus,
                myClaimAttemptCount,
                item.getCreatedAt(),
                item.getUpdatedAt()
        );
    }
}
