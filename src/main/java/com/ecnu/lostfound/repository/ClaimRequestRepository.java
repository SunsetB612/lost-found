package com.ecnu.lostfound.repository;

import com.ecnu.lostfound.domain.entity.ClaimRequest;
import com.ecnu.lostfound.domain.enums.ClaimStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ClaimRequestRepository extends JpaRepository<ClaimRequest, Long> {

    List<ClaimRequest> findByFoundItemIdOrderByCreatedAtDesc(Long foundItemId);

    List<ClaimRequest> findByClaimantIdOrderByCreatedAtDesc(Long claimantId);

    long countByFoundItemIdAndStatus(Long foundItemId, ClaimStatus status);
}
