package com.ecnu.lostfound.claim;

import com.ecnu.lostfound.domain.entity.Item;
import com.ecnu.lostfound.file.ImageStorageService;
import com.ecnu.lostfound.repository.ClaimRequestRepository;
import com.ecnu.lostfound.repository.ItemRepository;
import com.ecnu.lostfound.repository.MessageRepository;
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
import java.util.List;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ClaimFlowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ClaimRequestRepository claimRepository;

    @Autowired
    private ItemRepository itemRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ImageStorageService imageStorageService;

    private String ownerUsername;
    private String claimantUsername;
    private String outsiderUsername;
    private Long itemId;
    private Long claimId;

    @AfterEach
    void cleanUp() {
        if (claimId != null) {
            claimRepository.findById(claimId).ifPresent(claim -> {
                messageRepository.deleteAll(
                        messageRepository.findByClaimRequestIdOrderByCreatedAtAsc(claimId)
                );
                claimRepository.delete(claim);
            });
        }
        if (itemId != null) {
            itemRepository.findById(itemId).ifPresent(item -> {
                imageStorageService.delete(item.getImageUrl());
                itemRepository.delete(item);
            });
        }
        if (ownerUsername != null) {
            userRepository.findByEmail(emailFor(ownerUsername))
                    .ifPresent(userRepository::delete);
        }
        if (claimantUsername != null) {
            userRepository.findByEmail(emailFor(claimantUsername))
                    .ifPresent(userRepository::delete);
        }
        if (outsiderUsername != null) {
            userRepository.findByEmail(emailFor(outsiderUsername))
                    .ifPresent(userRepository::delete);
        }
    }

    @Test
    void claimantAnswersQuestionsAndOwnerApproves() throws Exception {
        ownerUsername = uniqueUsername("owner");
        claimantUsername = uniqueUsername("claimant");
        outsiderUsername = uniqueUsername("outsider");
        MockHttpSession ownerSession = registerAndLogin(ownerUsername);
        MockHttpSession claimantSession = registerAndLogin(claimantUsername);
        MockHttpSession outsiderSession = registerAndLogin(outsiderUsername);

        String eventTime = LocalDateTime.now()
                .minusHours(1)
                .format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
        MvcResult itemResult = mockMvc.perform(multipart("/api/items")
                        .file(new MockMultipartFile(
                                "image",
                                "item.png",
                                MediaType.IMAGE_PNG_VALUE,
                                new byte[]{1, 2, 3}
                        ))
                        .param("title", "捡到一副耳机")
                        .param("description", "图书馆拾到")
                        .param("type", "FOUND")
                        .param("category", "ELECTRONICS")
                        .param("color", "黑色")
                        .param("location", "图书馆")
                        .param("eventTime", eventTime)
                        .param("questions", "耳机是什么颜色？")
                        .param("questions", "有没有耳机盒？")
                        .session(ownerSession))
                .andExpect(status().isCreated())
                .andReturn();
        itemId = number(itemResult, "$.id");

        mockMvc.perform(get("/api/items/{id}/claim-questions", itemId)
                        .session(ownerSession))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("不能认领自己发布的物品"));

        MvcResult questionsResult = mockMvc.perform(
                        get("/api/items/{id}/claim-questions", itemId)
                                .session(claimantSession)
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andReturn();
        List<Integer> questionIds = JsonPath.read(
                questionsResult.getResponse().getContentAsString(),
                "$[*].id"
        );

        String claimBody = """
                {
                  "note": "应该是我昨天丢的",
                  "answers": [
                    {"questionId": %d, "answerText": "黑色"},
                    {"questionId": %d, "answerText": "有一个灰色耳机盒"}
                  ]
                }
                """.formatted(questionIds.get(0), questionIds.get(1));

        MvcResult claimResult = mockMvc.perform(post("/api/items/{id}/claims", itemId)
                        .session(claimantSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(claimBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.answers.length()").value(2))
                .andReturn();
        claimId = number(claimResult, "$.id");

        mockMvc.perform(get("/api/items")
                        .param("status", "OPEN")
                        .param("includeClaiming", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[?(@.id == " + itemId + ")]").exists());

        mockMvc.perform(post("/api/items/{id}/claims", itemId)
                        .session(claimantSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(claimBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("你已经提交过认领申请"));

        mockMvc.perform(get("/api/claims/received").session(ownerSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].claimantUsername").value(claimantUsername))
                .andExpect(jsonPath("$[0].answers[0].answerText").exists());

        mockMvc.perform(post("/api/claims/{id}/approve", claimId)
                        .session(ownerSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        mockMvc.perform(get("/api/claims/mine").session(claimantSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("APPROVED"));

        Item item = itemRepository.findById(itemId).orElseThrow();
        org.junit.jupiter.api.Assertions.assertEquals(
                "AWAITING_RETURN",
                item.getStatus().name()
        );

        mockMvc.perform(get("/api/items/{id}/claim-questions", itemId)
                        .session(outsiderSession))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("该物品当前不能申请认领"));
    }

    private MockHttpSession registerAndLogin(String username) throws Exception {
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
        return (MockHttpSession) loginResult.getRequest().getSession(false);
    }

    private String uniqueUsername(String prefix) {
        return prefix + "_" + UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 10);
    }

    private String emailFor(String username) {
        return username + "@example.com";
    }

    private Long number(MvcResult result, String path) throws Exception {
        Object value = JsonPath.read(
                result.getResponse().getContentAsString(),
                path
        );
        return ((Number) value).longValue();
    }
}
