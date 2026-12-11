package com.ecnu.lostfound.message.dto;

import com.ecnu.lostfound.domain.entity.Message;
import com.ecnu.lostfound.domain.enums.ClaimStatus;
import com.ecnu.lostfound.domain.enums.MessageType;

import java.time.LocalDateTime;

public record SystemNotificationResponse(
        Long id,
        Long claimId,
        Long itemId,
        String itemTitle,
        String itemImageUrl,
        String content,
        ClaimStatus claimStatus,
        LocalDateTime readAt,
        LocalDateTime createdAt
) {

    public static SystemNotificationResponse from(Message message) {
        ClaimStatus claimStatus = message.getClaimRequest().getStatus();
        String content =
                message.getMessageType() == MessageType.SYSTEM
                        && claimStatus == ClaimStatus.REJECTED
                        ? "认领申请未通过"
                        : normalizeSystemContent(message);
        return new SystemNotificationResponse(
                message.getId(),
                message.getClaimRequest().getId(),
                message.getClaimRequest().getFoundItem().getId(),
                message.getClaimRequest().getFoundItem().getTitle(),
                message.getClaimRequest().getFoundItem().getImageUrl(),
                content,
                claimStatus,
                message.getReadAt(),
                message.getCreatedAt()
        );
    }

    private static String normalizeSystemContent(Message message) {
        String content = message.getContent();
        if (content.startsWith("“")) {
            int closingQuote = content.indexOf('”');
            if (closingQuote >= 0) {
                String suffix = content.substring(closingQuote + 1);
                if (suffix.startsWith("有一条新的认领申请")) {
                    content = suffix;
                } else if (suffix.startsWith("收到一份新的认领申请")) {
                    content = "有一条新的认领申请";
                } else if (suffix.startsWith("的认领申请")) {
                    content = suffix.substring(1);
                }
            }
        }
        return content
                .replace("收到一份新的认领申请", "有一条新的认领申请")
                .replace("的认领申请内容已修改", "的认领申请已更新")
                .replace("认领申请内容已修改", "认领申请已更新");
    }
}
