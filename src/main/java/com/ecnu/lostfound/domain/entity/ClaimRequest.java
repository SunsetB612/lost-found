package com.ecnu.lostfound.domain.entity;

import com.ecnu.lostfound.domain.enums.ClaimStatus;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(
        name = "claim_requests",
        indexes = {
                @Index(name = "idx_claim_requests_item_status", columnList = "found_item_id,status"),
                @Index(name = "idx_claim_requests_claimant", columnList = "claimant_user_id")
        }
)
public class ClaimRequest extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "found_item_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_claim_requests_item")
    )
    private Item foundItem;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "claimant_user_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_claim_requests_claimant")
    )
    private User claimant;

    @Column(columnDefinition = "TEXT")
    private String note;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ClaimStatus status = ClaimStatus.PENDING;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Column(name = "reject_reason", length = 255)
    private String rejectReason;

    @OneToMany(mappedBy = "claimRequest", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ClaimAnswer> answers = new ArrayList<>();

    public static ClaimRequest create(Item foundItem, User claimant, String note) {
        ClaimRequest claim = new ClaimRequest();
        claim.foundItem = foundItem;
        claim.claimant = claimant;
        claim.note = note;
        claim.status = ClaimStatus.PENDING;
        return claim;
    }
}
