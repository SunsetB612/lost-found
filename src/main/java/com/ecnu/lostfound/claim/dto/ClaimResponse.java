package com.ecnu.lostfound.claim.dto;

import com.ecnu.lostfound.domain.entity.ClaimAnswer;
import com.ecnu.lostfound.domain.entity.ClaimRequest;
import com.ecnu.lostfound.domain.enums.ClaimStatus;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

public record ClaimResponse(
        Long id,
        Long itemId,
        String itemTitle,
        String itemImageUrl,
        Long ownerId,
        String ownerUsername,
        Long claimantId,
        String claimantUsername,
        String note,
        ClaimStatus status,
        String rejectReason,
        List<ClaimAnswerResponse> answers,
        LocalDateTime reviewedAt,
        LocalDateTime createdAt,
        int attemptCount,
        boolean canRetry
) {

    public static ClaimResponse from(ClaimRequest claim) {
        return from(claim, 0, false);
    }

    public static ClaimResponse from(
            ClaimRequest claim,
            int attemptCount,
            boolean canRetry
    ) {
        List<ClaimAnswerResponse> answers = claim.getAnswers().stream()
                .sorted(Comparator.comparing(
                        ClaimAnswer::getItemQuestion,
                        Comparator.comparing(question -> question.getId())
                ))
                .map(answer -> new ClaimAnswerResponse(
                        answer.getItemQuestion().getId(),
                        answer.getItemQuestion().getQuestionText(),
                        answer.getAnswerText()
                ))
                .toList();

        return new ClaimResponse(
                claim.getId(),
                claim.getFoundItem().getId(),
                claim.getFoundItem().getTitle(),
                claim.getFoundItem().getImageUrl(),
                claim.getFoundItem().getUser().getId(),
                claim.getFoundItem().getUser().getUsername(),
                claim.getClaimant().getId(),
                claim.getClaimant().getUsername(),
                claim.getNote(),
                claim.getStatus(),
                claim.getRejectReason(),
                answers,
                claim.getReviewedAt(),
                claim.getCreatedAt(),
                attemptCount,
                canRetry
        );
    }
}
