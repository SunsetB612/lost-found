package com.ecnu.lostfound.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "邮箱不能为空")
        @Email(message = "请输入正确的邮箱地址")
        @Size(max = 255, message = "邮箱不能超过 255 个字符")
        String email,

        @NotBlank(message = "用户名不能为空")
        @Size(min = 2, max = 50, message = "用户名需为 2-50 个字符")
        @Pattern(
                regexp = "^[\\p{L}\\p{N}_]+$",
                message = "用户名只能包含中文、字母、数字和下划线"
        )
        String username,

        @NotBlank(message = "密码不能为空")
        @Size(min = 6, max = 64, message = "密码长度必须在 6 到 64 位之间")
        String password,

        @NotBlank(message = "请再次输入密码")
        String confirmPassword
) {
}
