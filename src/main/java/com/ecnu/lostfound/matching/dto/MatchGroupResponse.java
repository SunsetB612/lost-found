package com.ecnu.lostfound.matching.dto;

import com.ecnu.lostfound.domain.enums.ItemType;

import java.util.List;

public record MatchGroupResponse(
        Long ownItemId,
        String ownItemTitle,
        ItemType ownItemType,
        String ownItemImageUrl,
        List<MatchCandidateResponse> candidates
) {
}
