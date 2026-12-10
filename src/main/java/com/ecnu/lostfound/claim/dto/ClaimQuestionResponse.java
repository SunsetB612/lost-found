package com.ecnu.lostfound.claim.dto;

import com.ecnu.lostfound.domain.entity.ItemQuestion;

public record ClaimQuestionResponse(Long id, String questionText) {

    public static ClaimQuestionResponse from(ItemQuestion question) {
        return new ClaimQuestionResponse(
                question.getId(),
                question.getQuestionText()
        );
    }
}
