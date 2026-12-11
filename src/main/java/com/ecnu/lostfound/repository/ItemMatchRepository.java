package com.ecnu.lostfound.repository;

import com.ecnu.lostfound.domain.entity.ItemMatch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface ItemMatchRepository extends JpaRepository<ItemMatch, Long> {

    Optional<ItemMatch> findByLostItemIdAndFoundItemId(Long lostItemId, Long foundItemId);

    List<ItemMatch> findByLostItemIdOrFoundItemIdOrderByTotalScoreDesc(
            Long lostItemId,
            Long foundItemId
    );

    @Query("""
            select match
            from ItemMatch match
            join fetch match.lostItem lostItem
            join fetch match.foundItem foundItem
            where lostItem.user.id = :userId
               or foundItem.user.id = :userId
            order by match.totalScore desc, match.updatedAt desc
            """)
    List<ItemMatch> findAllForUser(@Param("userId") Long userId);

    @Modifying
    @Transactional
    @Query("""
            delete from ItemMatch match
            where match.lostItem.id = :itemId
               or match.foundItem.id = :itemId
            """)
    void deleteAllForItem(@Param("itemId") Long itemId);
}
