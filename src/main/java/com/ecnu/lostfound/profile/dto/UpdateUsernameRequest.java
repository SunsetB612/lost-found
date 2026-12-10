package com.ecnu.lostfound.profile.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateUsernameRequest(
        @NotBlank(message = "用户名不能为空")
        @Size(min = 2, max = 50, message = "用户名需为 2-50 个字符")
        @Pattern(
                regexp = "^[\\p{L}\\p{N}_]+$",
                message = "用户名只能包含中文、字母、数字和下划线"
        )
        String username
) {
}
