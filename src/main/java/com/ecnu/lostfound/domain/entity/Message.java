package com.ecnu.lostfound.domain.entity;

import com.ecnu.lostfound.domain.enums.MessageType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(
        name = "messages",
        indexes = {
                @Index(name = "idx_messages_claim_created", columnList = "claim_request_id,created_at"),
                @Index(name = "idx_messages_receiver_read", columnList = "receiver_user_id,read_at")
        }
)
public class Message {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "claim_request_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_messages_claim")
    )
    private ClaimRequest claimRequest;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "sender_user_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_messages_sender")
    )
    private User sender;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "receiver_user_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_messages_receiver")
    )
    private User receiver;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "message_type", nullable = false, length = 20)
    private MessageType messageType = MessageType.TEXT;

    @Column(name = "read_at")
    private LocalDateTime readAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public static Message create(
            ClaimRequest claimRequest,
            User sender,
            User receiver,
            String content,
            MessageType messageType
    ) {
        Message message = new Message();
        message.claimRequest = claimRequest;
        message.sender = sender;
        message.receiver = receiver;
        message.content = content;
        message.messageType = messageType;
        return message;
    }

    public static Message createImage(
            ClaimRequest claimRequest,
            User sender,
            User receiver,
            String imageUrl
    ) {
        Message message = create(
                claimRequest,
                sender,
                receiver,
                "图片",
                MessageType.IMAGE
        );
        message.imageUrl = imageUrl;
        return message;
    }
}
