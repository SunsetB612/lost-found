package com.ecnu.lostfound.auth;

import com.ecnu.lostfound.domain.entity.User;
import com.ecnu.lostfound.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AuthFlowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private final List<String> emails = new ArrayList<>();

    @AfterEach
    void removeTestUser() {
        emails.forEach(email ->
                userRepository.findByEmail(email).ifPresent(userRepository::delete)
        );
    }

    @Test
    void registerLoginReadCurrentUserAndLogout() throws Exception {
        String username = "auth_" + UUID.randomUUID().toString()
                .replace("-", "")
                .substring(0, 12);
        String email = username + "@example.com";
        emails.add(email);
        String password = "testpass123";

        String registerBody = """
                {
                  "email": "%s",
                  "username": "%s",
                  "password": "%s",
                  "confirmPassword": "%s"
                }
                """.formatted(email, username, password, password);

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.username").value(username));

        User storedUser = userRepository.findByEmail(email).orElseThrow();
        assertNotEquals(password, storedUser.getPasswordHash());
        assertTrue(passwordEncoder.matches(password, storedUser.getPasswordHash()));

        var loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("email", email)
                        .param("password", password))
                .andExpect(status().isNoContent())
                .andReturn();

        MockHttpSession session = (MockHttpSession) loginResult.getRequest().getSession(false);

        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.username").value(username));

        mockMvc.perform(post("/api/auth/logout").session(session))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginWithUnknownUserReturnsReadableMessage() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("email", "missing@example.com")
                        .param("password", "wrong-password"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("邮箱或密码错误"));
    }

    @Test
    void differentEmailsCanUseSameUsername() throws Exception {
        String username = "duplicate_name";
        String firstEmail = "first_" + UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 8) + "@example.com";
        String secondEmail = "second_" + UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 8) + "@example.com";
        emails.add(firstEmail);
        emails.add(secondEmail);

        for (String email : List.of(firstEmail, secondEmail)) {
            mockMvc.perform(post("/api/auth/register")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "email": "%s",
                                      "username": "%s",
                                      "password": "testpass123",
                                      "confirmPassword": "testpass123"
                                    }
                                    """.formatted(email, username)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.username").value(username));
        }
    }
}
