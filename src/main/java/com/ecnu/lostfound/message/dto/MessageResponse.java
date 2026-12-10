package com.ecnu.lostfound.message.dto;

import com.ecnu.lostfound.domain.entity.Message;
import com.ecnu.lostfound.domain.enums.MessageType;

import java.time.LocalDateTime;

public record MessageResponse(
        Long id,
        Long claimId,
        Long senderId,
        String senderUsername,
        String senderAvatarUrl,
        String content,
        String imageUrl,
        MessageType messageType,
        LocalDateTime readAt,
        LocalDateTime createdAt
) {

    public static MessageResponse from(Message message) {
        return new MessageResponse(
                message.getId(),
                message.getClaimRequest().getId(),
                message.getSender().getId(),
                message.getSender().getUsername(),
                message.getSender().getAvatarUrl(),
                message.getContent(),
                message.getImageUrl(),
                message.getMessageType(),
                message.getReadAt(),
                message.getCreatedAt()
        );
    }
}
