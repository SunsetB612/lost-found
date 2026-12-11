package com.ecnu.lostfound.message.dto;

import com.ecnu.lostfound.domain.enums.ClaimStatus;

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
        long unreadCount,
        ClaimStatus claimStatus
) {
}
