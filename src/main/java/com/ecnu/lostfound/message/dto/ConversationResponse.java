package com.ecnu.lostfound.message.dto;

import java.time.LocalDateTime;

public record ConversationResponse(
        Long claimId,
        Long itemId,
        String itemTitle,
        String itemImageUrl,
        Long otherUserId,
        String otherUsername,
        String otherAvatarUrl,
        String latestMessage,
        LocalDateTime latestMessageAt,
        long unreadCount
) {
}
