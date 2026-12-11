package com.ecnu.lostfound.matching.dto;

import com.ecnu.lostfound.item.dto.ItemResponse;

import java.util.List;

public record MatchCandidateResponse(
        Long matchId,
        ItemResponse item,
        int score,
        String level,
        List<String> reasons
) {
}
