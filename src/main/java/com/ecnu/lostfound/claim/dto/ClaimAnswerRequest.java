package com.ecnu.lostfound.claim.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ClaimAnswerRequest(
        @NotNull(message = "问题 ID 不能为空")
        Long questionId,

        @NotBlank(message = "验证问题答案不能为空")
        @Size(max = 1000, message = "验证问题答案不能超过 1000 个字符")
        String answerText
) {
}
