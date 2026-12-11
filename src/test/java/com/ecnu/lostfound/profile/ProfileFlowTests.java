package com.ecnu.lostfound.profile;

import com.ecnu.lostfound.file.ImageStorageService;
import com.ecnu.lostfound.repository.ItemRepository;
import com.ecnu.lostfound.repository.ItemMatchRepository;
import com.ecnu.lostfound.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ProfileFlowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ItemRepository itemRepository;

    @Autowired
    private ItemMatchRepository itemMatchRepository;

    @Autowired
    private ImageStorageService imageStorageService;

    private String username;
    private String updatedUsername;
    private String email;
    private Long itemId;
    private String avatarUrl;

    @AfterEach
    void cleanUp() {
        if (itemId != null) {
            itemRepository.findById(itemId).ifPresent(item -> {
                itemMatchRepository.deleteAllForItem(itemId);
                itemRepository.delete(item);
            });
        }
        imageStorageService.delete(avatarUrl);
        if (email != null) {
            userRepository.findByEmail(email)
                    .ifPresent(userRepository::delete);
        }
    }

    @Test
    void profileIncludesAccountAndPublishingStatistics() throws Exception {
        username = "profile_"
                + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
        email = username + "@example.com";
        String password = "testpass123";

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "username": "%s",
                                  "password": "%s",
                                  "confirmPassword": "%s"
                                }
                                """.formatted(email, username, password, password)))
                .andExpect(status().isCreated());

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("email", email)
                        .param("password", password))
                .andExpect(status().isNoContent())
                .andReturn();
        MockHttpSession session =
                (MockHttpSession) loginResult.getRequest().getSession(false);

        updatedUsername = "用户更新_"
                + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        mockMvc.perform(put("/api/profile/username")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username": "%s"}
                                """.formatted(updatedUsername)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(updatedUsername));

        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(updatedUsername));

        MvcResult avatarResult = mockMvc.perform(
                        multipart("/api/profile/avatar")
                                .file(new MockMultipartFile(
                                        "avatar",
                                        "avatar.png",
                                        MediaType.IMAGE_PNG_VALUE,
                                        new byte[]{1, 2, 3}
                                ))
                                .session(session)
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarUrl").isNotEmpty())
                .andReturn();
        avatarUrl = JsonPath.read(
                avatarResult.getResponse().getContentAsString(),
                "$.avatarUrl"
        );

        String eventTime = LocalDateTime.now()
                .minusHours(1)
                .format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
        MvcResult itemResult = mockMvc.perform(multipart("/api/items")
                        .param("title", "个人中心统计测试耳机")
                        .param("description", "用于个人中心统计测试")
                        .param("type", "FOUND")
                        .param("category", "ELECTRONICS")
                        .param("color", "黑色")
                        .param("location", "图书馆")
                        .param("eventTime", eventTime)
                        .param("questions", "内部是什么颜色？")
                        .session(session))
                .andExpect(status().isCreated())
                .andReturn();
        itemId = ((Number) JsonPath.read(
                itemResult.getResponse().getContentAsString(),
                "$.id"
        )).longValue();

        mockMvc.perform(get("/api/profile").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.username").value(updatedUsername))
                .andExpect(jsonPath("$.avatarUrl").value(avatarUrl))
                .andExpect(jsonPath("$.publishedItems").value(1))
                .andExpect(jsonPath("$.lostItems").value(0))
                .andExpect(jsonPath("$.foundItems").value(1))
                .andExpect(jsonPath("$.activeItems").value(1))
                .andExpect(jsonPath("$.submittedClaims").value(0))
                .andExpect(jsonPath("$.receivedClaims").value(0));
    }
}
