package com.ecnu.lostfound.item;

import com.ecnu.lostfound.domain.entity.Item;
import com.ecnu.lostfound.file.ImageStorageService;
import com.ecnu.lostfound.repository.ItemRepository;
import com.ecnu.lostfound.repository.ItemMatchRepository;
import com.ecnu.lostfound.repository.MatchNotificationRepository;
import com.ecnu.lostfound.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ItemFlowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ItemRepository itemRepository;

    @Autowired
    private ItemMatchRepository itemMatchRepository;

    @Autowired
    private MatchNotificationRepository matchNotificationRepository;

    @Autowired
    private ImageStorageService imageStorageService;

    private String username;
    private Long itemId;
    private final List<String> uploadedImageUrls = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        if (itemId != null) {
            Item item = itemRepository.findById(itemId).orElse(null);
            if (item != null) {
                matchNotificationRepository.deleteBySourceItemId(itemId);
                itemMatchRepository.deleteAllForItem(itemId);
                if (item.getImageUrl() != null) {
                    uploadedImageUrls.add(item.getImageUrl());
                }
                itemRepository.delete(item);
            }
        }
        uploadedImageUrls.stream().distinct().forEach(imageStorageService::delete);
        if (username != null) {
            userRepository.findByEmail(emailFor(username))
                    .ifPresent(userRepository::delete);
        }
    }

    @Test
    void publishSearchViewAndCloseItem() throws Exception {
        username = "item_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        String email = emailFor(username);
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

        MockMultipartFile image = new MockMultipartFile(
                "image",
                "headphones.png",
                MediaType.IMAGE_PNG_VALUE,
                new byte[]{1, 2, 3, 4}
        );
        MockMultipartFile secondImage = new MockMultipartFile(
                "images",
                "case.png",
                MediaType.IMAGE_PNG_VALUE,
                new byte[]{5, 6, 7}
        );
        String eventTime = LocalDateTime.now()
                .minusHours(1)
                .format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
        String title = "测试耳机盒-" + UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 8);

        MvcResult createResult = mockMvc.perform(multipart("/api/items")
                        .file(image)
                        .file(secondImage)
                        .param("title", title)
                        .param("description", "教学楼附近拾到，外观完好")
                        .param("type", "FOUND")
                        .param("category", "ELECTRONICS")
                        .param("color", "黑色")
                        .param("location", "教学楼")
                        .param("eventTime", eventTime)
                        .param("questions", "耳机盒内部是什么颜色？")
                        .session(session))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value(title))
                .andExpect(jsonPath("$.imageUrl", startsWith("/uploads/")))
                .andExpect(jsonPath("$.imageUrls.length()").value(2))
                .andExpect(jsonPath("$.questions[0]").value("耳机盒内部是什么颜色？"))
                .andReturn();
        uploadedImageUrls.addAll(JsonPath.read(
                createResult.getResponse().getContentAsString(),
                "$.imageUrls"
        ));

        itemId = Long.valueOf(
                com.jayway.jsonpath.JsonPath.read(
                        createResult.getResponse().getContentAsString(),
                        "$.id"
                ).toString()
        );
        assertNotNull(itemId);

        mockMvc.perform(get("/api/items")
                        .param("q", title)
                        .param("type", "FOUND")
                        .param("status", "OPEN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value(title))
                .andExpect(jsonPath("$.content[0].questions").isEmpty());

        mockMvc.perform(get("/api/items")
                        .param("eventDate", eventTime.substring(0, 10))
                        .param("type", "FOUND")
                        .param("status", "OPEN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath(
                        "$.content[?(@.id == " + itemId + ")]"
                ).exists());

        mockMvc.perform(get("/api/items/{id}", itemId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questions").isEmpty());

        mockMvc.perform(get("/api/items/{id}", itemId).session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questions[0]").value("耳机盒内部是什么颜色？"));

        String retainedImageUrl = uploadedImageUrls.get(0);
        mockMvc.perform(multipart(
                                HttpMethod.PUT,
                                "/api/items/{id}",
                                itemId
                        )
                        .param("title", title)
                        .param("description", "教学楼附近拾到，外观完好")
                        .param("type", "FOUND")
                        .param("category", "ELECTRONICS")
                        .param("color", "黑色")
                        .param("location", "教学楼")
                        .param("eventTime", eventTime)
                        .param("questions", "耳机盒内部是什么颜色？")
                        .param("retainedImageUrls", retainedImageUrl)
                        .param("imagesSpecified", "true")
                        .session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.imageUrl").value(retainedImageUrl))
                .andExpect(jsonPath("$.imageUrls.length()").value(1));

        mockMvc.perform(post("/api/items/{id}/close", itemId).session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLOSED"));

        mockMvc.perform(get("/api/items")
                        .param("q", title))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        mockMvc.perform(get("/api/items/{id}", itemId))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("物品不存在或已关闭"));

        mockMvc.perform(get("/api/items/{id}", itemId).session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLOSED"));

        mockMvc.perform(post("/api/items/{id}/reopen", itemId)
                        .session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("OPEN"));

        mockMvc.perform(get("/api/items")
                        .param("q", title)
                        .param("status", "OPEN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(get("/api/items/{id}", itemId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("OPEN"));
    }

    @Test
    void ownerCanMarkLostItemResolved() throws Exception {
        username = "resolve_" + UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 10);
        String email = emailFor(username);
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

        String eventTime = LocalDateTime.now()
                .minusHours(1)
                .format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
        MvcResult createResult = mockMvc.perform(multipart("/api/items")
                        .param("title", "寻找校园卡")
                        .param("description", "在食堂遗失")
                        .param("type", "LOST")
                        .param("category", "CARD")
                        .param("color", "蓝色")
                        .param("location", "食堂")
                        .param("eventTime", eventTime)
                        .session(session))
                .andExpect(status().isCreated())
                .andReturn();
        itemId = Long.valueOf(
                JsonPath.read(
                        createResult.getResponse().getContentAsString(),
                        "$.id"
                ).toString()
        );

        mockMvc.perform(post("/api/items/{id}/resolve", itemId)
                        .session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"));

        mockMvc.perform(multipart(
                                HttpMethod.PUT,
                                "/api/items/{id}",
                                itemId
                        )
                        .param("title", "寻找校园卡")
                        .param("description", "在食堂遗失")
                        .param("type", "LOST")
                        .param("category", "CARD")
                        .param("color", "蓝色")
                        .param("location", "食堂")
                        .param("eventTime", eventTime)
                        .session(session))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("只有进行中的信息可以修改"));
    }

    private String emailFor(String username) {
        return username + "@example.com";
    }
}
