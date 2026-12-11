package com.ecnu.lostfound.claim.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ClaimCreateRequest(
        @Size(max = 500, message = "补充说明不能超过 500 个字符")
        String note,

        @NotEmpty(message = "请回答所有验证问题")
        List<@Valid ClaimAnswerRequest> answers
) {
}
