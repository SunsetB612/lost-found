package com.ecnu.lostfound.claim.dto;

import jakarta.validation.constraints.Size;

public record ClaimDecisionRequest(
        @Size(max = 255, message = "拒绝原因不能超过 255 个字符")
        String reason
) {
}
