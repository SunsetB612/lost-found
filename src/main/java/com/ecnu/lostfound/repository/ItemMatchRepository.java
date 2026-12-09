package com.ecnu.lostfound.repository;

import com.ecnu.lostfound.domain.entity.ItemMatch;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ItemMatchRepository extends JpaRepository<ItemMatch, Long> {

    Optional<ItemMatch> findByLostItemIdAndFoundItemId(Long lostItemId, Long foundItemId);

    List<ItemMatch> findByLostItemIdOrFoundItemIdOrderByTotalScoreDesc(
            Long lostItemId,
            Long foundItemId
    );
}
