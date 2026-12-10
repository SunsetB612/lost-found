package com.ecnu.lostfound.repository;

import com.ecnu.lostfound.domain.entity.ClaimRequest;
import com.ecnu.lostfound.domain.enums.ClaimStatus;
import org.springframework.data.jpa.repository.JpaRepository;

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

    boolean existsByFoundItemIdAndClaimantIdAndStatusIn(
            Long foundItemId,
            Long claimantId,
            Collection<ClaimStatus> statuses
    );

    boolean existsByFoundItemIdAndStatus(Long foundItemId, ClaimStatus status);
}
