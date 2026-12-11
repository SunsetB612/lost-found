package com.ecnu.lostfound.repository;

import com.ecnu.lostfound.domain.entity.ClaimRequest;
import com.ecnu.lostfound.domain.enums.ClaimStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface ClaimRequestRepository extends JpaRepository<ClaimRequest, Long> {

    List<ClaimRequest> findByFoundItemIdOrderByCreatedAtDesc(Long foundItemId);

    List<ClaimRequest> findByClaimantIdOrderByCreatedAtDesc(Long claimantId);

    List<ClaimRequest> findByFoundItemUserIdOrderByCreatedAtDesc(Long userId);

    List<ClaimRequest> findByClaimantIdAndStatusOrderByCreatedAtDesc(
            Long claimantId,
            ClaimStatus status
    );

    List<ClaimRequest> findByFoundItemUserIdAndStatusOrderByCreatedAtDesc(
            Long userId,
            ClaimStatus status
    );

    List<ClaimRequest> findByFoundItemIdAndStatus(
            Long foundItemId,
            ClaimStatus status
    );

    long countByFoundItemIdAndStatus(Long foundItemId, ClaimStatus status);

    @Query("""
            select count(claim)
            from ClaimRequest claim
            where claim.foundItem.id = :foundItemId
              and claim.claimant.id = :claimantId
              and claim.status in :statuses
            """)
    long countByItemAndClaimantAndStatusIn(
            @Param("foundItemId") Long foundItemId,
            @Param("claimantId") Long claimantId,
            @Param("statuses") Collection<ClaimStatus> statuses
    );

    @Query("""
            select count(claim)
            from ClaimRequest claim
            where claim.foundItem.id = :foundItemId
              and claim.claimant.id = :claimantId
            """)
    long countByItemAndClaimant(
            @Param("foundItemId") Long foundItemId,
            @Param("claimantId") Long claimantId
    );

    @Query("""
            select claim
            from ClaimRequest claim
            where claim.foundItem.id = :foundItemId
              and claim.claimant.id = :claimantId
            order by claim.createdAt desc, claim.id desc
            """)
    List<ClaimRequest> findByItemAndClaimantOrderByLatest(
            @Param("foundItemId") Long foundItemId,
            @Param("claimantId") Long claimantId
    );

    boolean existsByFoundItemIdAndStatus(Long foundItemId, ClaimStatus status);
}
