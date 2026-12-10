package com.ecnu.lostfound.profile;

import com.ecnu.lostfound.domain.entity.ClaimRequest;
import com.ecnu.lostfound.domain.entity.Item;
import com.ecnu.lostfound.domain.entity.User;
import com.ecnu.lostfound.domain.enums.ClaimStatus;
import com.ecnu.lostfound.domain.enums.ItemStatus;
import com.ecnu.lostfound.domain.enums.ItemType;
import com.ecnu.lostfound.repository.ClaimRequestRepository;
import com.ecnu.lostfound.repository.ItemRepository;
import com.ecnu.lostfound.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final UserRepository userRepository;
    private final ItemRepository itemRepository;
    private final ClaimRequestRepository claimRepository;

    @Transactional(readOnly = true)
    public ProfileResponse getProfile(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("用户不存在"));
        List<Item> items =
                itemRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        List<ClaimRequest> submitted =
                claimRepository.findByClaimantIdOrderByCreatedAtDesc(user.getId());
        List<ClaimRequest> received =
                claimRepository.findByFoundItemUserIdOrderByCreatedAtDesc(user.getId());

        return new ProfileResponse(
                user.getId(),
                user.getUsername(),
                user.getAvatarUrl(),
                user.getStatus(),
                user.getCreatedAt(),
                items.size(),
                countItems(items, ItemType.LOST),
                countItems(items, ItemType.FOUND),
                countActiveItems(items),
                countItems(items, ItemStatus.RESOLVED),
                submitted.size(),
                countClaims(submitted, ClaimStatus.PENDING),
                countClaims(submitted, ClaimStatus.APPROVED),
                received.size(),
                countClaims(received, ClaimStatus.PENDING)
        );
    }

    private int countItems(List<Item> items, ItemType type) {
        return (int) items.stream()
                .filter(item -> item.getType() == type)
                .count();
    }

    private int countItems(List<Item> items, ItemStatus status) {
        return (int) items.stream()
                .filter(item -> item.getStatus() == status)
                .count();
    }

    private int countActiveItems(List<Item> items) {
        return (int) items.stream()
                .filter(item ->
                        item.getStatus() == ItemStatus.OPEN
                                || item.getStatus() == ItemStatus.CLAIMING
                                || item.getStatus() == ItemStatus.AWAITING_RETURN)
                .count();
    }

    private int countClaims(
            List<ClaimRequest> claims,
            ClaimStatus status
    ) {
        return (int) claims.stream()
                .filter(claim -> claim.getStatus() == status)
                .count();
    }
}
