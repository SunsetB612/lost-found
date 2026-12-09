package com.ecnu.lostfound.auth;

import com.ecnu.lostfound.auth.dto.RegisterRequest;
import com.ecnu.lostfound.auth.dto.UserResponse;
import com.ecnu.lostfound.auth.exception.UsernameAlreadyExistsException;
import com.ecnu.lostfound.domain.entity.User;
import com.ecnu.lostfound.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public UserResponse register(RegisterRequest request) {
        String username = request.username().trim();
        if (userRepository.existsByUsername(username)) {
            throw new UsernameAlreadyExistsException(username);
        }

        User user = User.create(
                username,
                passwordEncoder.encode(request.password())
        );
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public UserResponse getByUsername(String username) {
        return userRepository.findByUsername(username)
                .map(UserResponse::from)
                .orElseThrow(() -> new IllegalStateException("当前用户不存在"));
    }
}
