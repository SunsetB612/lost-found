package com.ecnu.lostfound.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(
        name = "item_matches",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_item_matches_pair",
                columnNames = {"lost_item_id", "found_item_id"}
        ),
        indexes = {
                @Index(name = "idx_item_matches_score", columnList = "total_score")
        }
)
public class ItemMatch extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "lost_item_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_item_matches_lost_item")
    )
    private Item lostItem;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "found_item_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_item_matches_found_item")
    )
    private Item foundItem;

    @Column(name = "total_score", nullable = false, precision = 5, scale = 2)
    private BigDecimal totalScore;

    @Column(name = "score_detail", columnDefinition = "JSON")
    private String scoreDetail;

    @Column(name = "lost_owner_seen_at")
    private LocalDateTime lostOwnerSeenAt;

    @Column(name = "found_owner_seen_at")
    private LocalDateTime foundOwnerSeenAt;

    @Column(name = "lost_owner_dismissed_at")
    private LocalDateTime lostOwnerDismissedAt;

    @Column(name = "found_owner_dismissed_at")
    private LocalDateTime foundOwnerDismissedAt;

    public static ItemMatch create(
            Item lostItem,
            Item foundItem,
            BigDecimal totalScore,
            String scoreDetail
    ) {
        ItemMatch match = new ItemMatch();
        match.lostItem = lostItem;
        match.foundItem = foundItem;
        match.totalScore = totalScore;
        match.scoreDetail = scoreDetail;
        return match;
    }
}
