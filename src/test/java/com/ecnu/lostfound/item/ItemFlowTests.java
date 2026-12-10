package com.ecnu.lostfound.item;

import com.ecnu.lostfound.domain.entity.Item;
import com.ecnu.lostfound.file.ImageStorageService;
import com.ecnu.lostfound.repository.ItemRepository;
import com.ecnu.lostfound.repository.UserRepository;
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
    private ImageStorageService imageStorageService;

    private String username;
    private Long itemId;
    private String imageUrl;

    @AfterEach
    void cleanUp() {
        if (itemId != null) {
            Item item = itemRepository.findById(itemId).orElse(null);
            if (item != null) {
                imageUrl = item.getImageUrl();
                itemRepository.delete(item);
            }
        }
        imageStorageService.delete(imageUrl);
        if (username != null) {
            userRepository.findByUsername(username).ifPresent(userRepository::delete);
        }
    }

    @Test
    void publishSearchViewAndCloseItem() throws Exception {
        username = "item_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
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

        MockMultipartFile image = new MockMultipartFile(
                "image",
                "headphones.png",
                MediaType.IMAGE_PNG_VALUE,
                new byte[]{1, 2, 3, 4}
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
                .andExpect(jsonPath("$.questions[0]").value("耳机盒内部是什么颜色？"))
                .andReturn();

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

        mockMvc.perform(get("/api/items/{id}", itemId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questions").isEmpty());

        mockMvc.perform(get("/api/items/{id}", itemId).session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questions[0]").value("耳机盒内部是什么颜色？"));

        mockMvc.perform(post("/api/items/{id}/close", itemId).session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLOSED"));
    }
}
