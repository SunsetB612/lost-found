package com.ecnu.lostfound.claim.dto;

public record ClaimAnswerResponse(
        Long questionId,
        String questionText,
        String answerText
) {
}
