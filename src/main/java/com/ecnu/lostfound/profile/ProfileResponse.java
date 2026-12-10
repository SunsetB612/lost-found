package com.ecnu.lostfound.profile;

import com.ecnu.lostfound.domain.enums.UserStatus;

import java.time.LocalDateTime;

public record ProfileResponse(
        Long id,
        String email,
        String username,
        String avatarUrl,
        UserStatus status,
        LocalDateTime createdAt,
        int publishedItems,
        int lostItems,
        int foundItems,
        int activeItems,
        int resolvedItems,
        int submittedClaims,
        int pendingSubmittedClaims,
        int approvedClaims,
        int receivedClaims,
        int pendingReceivedClaims
) {
}
