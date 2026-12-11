package com.ecnu.lostfound.matching.dto;

import com.ecnu.lostfound.domain.entity.MatchNotification;

import java.time.LocalDateTime;

public record MatchUpdateNotificationResponse(
        Long id,
        String content,
        LocalDateTime readAt,
        LocalDateTime createdAt
) {

    public static MatchUpdateNotificationResponse from(
            MatchNotification notification
    ) {
        return new MatchUpdateNotificationResponse(
                notification.getId(),
                notification.getContent(),
                notification.getReadAt(),
                notification.getCreatedAt()
        );
    }
}
