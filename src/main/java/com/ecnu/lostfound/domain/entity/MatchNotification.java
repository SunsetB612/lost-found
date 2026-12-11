package com.ecnu.lostfound.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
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
        name = "match_notifications",
        indexes = {
                @Index(
                        name = "idx_match_notifications_recipient_created",
                        columnList = "recipient_user_id,created_at"
                ),
                @Index(
                        name = "idx_match_notifications_recipient_read",
                        columnList = "recipient_user_id,read_at"
                )
        }
)
public class MatchNotification extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "recipient_user_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_match_notifications_recipient")
    )
    private User recipient;

    @Column(nullable = false, length = 255)
    private String content;

    @Column(name = "source_item_id", nullable = false)
    private Long sourceItemId;

    @Column(name = "read_at")
    private LocalDateTime readAt;

    public static MatchNotification create(
            User recipient,
            Long sourceItemId,
            String content
    ) {
        MatchNotification notification = new MatchNotification();
        notification.recipient = recipient;
        notification.sourceItemId = sourceItemId;
        notification.content = content;
        return notification;
    }
}
