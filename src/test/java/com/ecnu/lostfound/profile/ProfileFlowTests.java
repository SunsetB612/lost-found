package com.ecnu.lostfound.profile;

import com.ecnu.lostfound.repository.ItemRepository;
import com.ecnu.lostfound.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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

    private String username;
    private Long itemId;

    @AfterEach
    void cleanUp() {
        if (itemId != null) {
            itemRepository.findById(itemId).ifPresent(itemRepository::delete);
        }
        if (username != null) {
            userRepository.findByUsername(username)
                    .ifPresent(userRepository::delete);
        }
    }

    @Test
    void profileIncludesAccountAndPublishingStatistics() throws Exception {
        username = "profile_"
                + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
        String password = "testpass123";

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "%s",
                                  "password": "%s"
                                }
                                """.formatted(username, password)))
                .andExpect(status().isCreated());

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("username", username)
                        .param("password", password))
                .andExpect(status().isNoContent())
                .andReturn();
        MockHttpSession session =
                (MockHttpSession) loginResult.getRequest().getSession(false);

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
                .andExpect(jsonPath("$.username").value(username))
                .andExpect(jsonPath("$.publishedItems").value(1))
                .andExpect(jsonPath("$.lostItems").value(0))
                .andExpect(jsonPath("$.foundItems").value(1))
                .andExpect(jsonPath("$.activeItems").value(1))
                .andExpect(jsonPath("$.submittedClaims").value(0))
                .andExpect(jsonPath("$.receivedClaims").value(0));
    }
}
