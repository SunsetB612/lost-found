package com.ecnu.lostfound.auth.dto;

import com.ecnu.lostfound.domain.entity.User;
import com.ecnu.lostfound.domain.enums.UserStatus;

public record UserResponse(
        Long id,
        String username,
        String avatarUrl,
        UserStatus status
) {

    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getAvatarUrl(),
                user.getStatus()
        );
    }
}
