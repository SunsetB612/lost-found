package com.ecnu.lostfound.message;

import com.ecnu.lostfound.domain.entity.Message;
import com.ecnu.lostfound.file.ImageStorageService;
import com.ecnu.lostfound.repository.ClaimRequestRepository;
import com.ecnu.lostfound.repository.ItemRepository;
import com.ecnu.lostfound.repository.ItemMatchRepository;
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
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class MessageFlowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ClaimRequestRepository claimRepository;

    @Autowired
    private ItemRepository itemRepository;

    @Autowired
    private ItemMatchRepository itemMatchRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private ImageStorageService imageStorageService;

    @Autowired
    private UserRepository userRepository;

    private final List<String> usernames = new ArrayList<>();
    private final List<Long> itemIds = new ArrayList<>();
    private final List<Long> claimIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long claimId : claimIds) {
            claimRepository.findById(claimId).ifPresent(claim -> {
                List<Message> messages =
                        messageRepository.findByClaimRequestIdOrderByCreatedAtAsc(claimId);
                messages.forEach(message ->
                        imageStorageService.delete(message.getImageUrl())
                );
                messageRepository.deleteAll(messages);
                claimRepository.delete(claim);
            });
        }
        for (Long itemId : itemIds) {
            itemRepository.findById(itemId).ifPresent(item -> {
                itemMatchRepository.deleteAllForItem(itemId);
                itemRepository.delete(item);
            });
        }
        for (String username : usernames) {
            userRepository.findByEmail(emailFor(username))
                    .ifPresent(userRepository::delete);
        }
    }

    @Test
    void approvedParticipantsCanMessageAndOnlyReceiverMessagesBecomeRead() throws Exception {
        String ownerUsername = uniqueUsername("message_owner");
        String claimantUsername = uniqueUsername("message_claimant");
        String outsiderUsername = uniqueUsername("message_outsider");
        usernames.add(ownerUsername);
        usernames.add(claimantUsername);
        usernames.add(outsiderUsername);

        MockHttpSession ownerSession = registerAndLogin(ownerUsername);
        MockHttpSession claimantSession = registerAndLogin(claimantUsername);
        MockHttpSession outsiderSession = registerAndLogin(outsiderUsername);

        Long itemId = createFoundItem(ownerSession, "捡到一副黑色耳机");
        Long claimId = createClaim(itemId, claimantSession, "耳机盒是灰色的");

        mockMvc.perform(post("/api/claims/{id}/approve", claimId)
                        .session(ownerSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        mockMvc.perform(get("/api/messages/conversations")
                        .session(claimantSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].claimId").value(claimId))
                .andExpect(jsonPath("$[0].otherUsername").value(ownerUsername))
                .andExpect(jsonPath("$[0].unreadCount").value(0))
                .andExpect(jsonPath("$[0].latestMessage")
                        .value("认领已通过，可以开始沟通"))
                .andExpect(jsonPath("$[0].claimStatus").value("APPROVED"));

        mockMvc.perform(get("/api/messages/system")
                        .session(claimantSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].content")
                        .value("认领申请已通过，现在可以通过站内消息沟通归还方式。"));

        mockMvc.perform(get("/api/claims/{id}/messages", claimId)
                        .session(outsiderSession))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("无权查看该会话"));

        mockMvc.perform(post("/api/claims/{id}/messages", claimId)
                        .session(claimantSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"content": "你好，我今晚可以去图书馆取吗？"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.senderUsername").value(claimantUsername))
                .andExpect(jsonPath("$.messageType").value("TEXT"));

        mockMvc.perform(get("/api/messages/unread-count")
                        .session(ownerSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(2));

        mockMvc.perform(get("/api/claims/{id}/messages", claimId)
                        .session(ownerSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].content")
                        .value("你好，我今晚可以去图书馆取吗？"));

        mockMvc.perform(post("/api/claims/{id}/messages/read", claimId)
                        .session(ownerSession))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/messages/unread-count")
                        .session(ownerSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(1));
        mockMvc.perform(post("/api/messages/system/read")
                        .session(ownerSession))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/messages/unread-count")
                        .session(ownerSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0));
        mockMvc.perform(get("/api/messages/unread-count")
                        .session(claimantSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(1));

        mockMvc.perform(post("/api/claims/{id}/messages", claimId)
                        .session(ownerSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"content": "可以，晚上七点图书馆一楼见。"}
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/messages/conversations")
                        .session(claimantSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].unreadCount").value(1))
                .andExpect(jsonPath("$[0].latestMessage")
                        .value("可以，晚上七点图书馆一楼见。"));

        MvcResult imageResult = mockMvc.perform(
                        multipart("/api/claims/{id}/messages/images", claimId)
                                .file(new MockMultipartFile(
                                        "image",
                                        "chat.png",
                                        MediaType.IMAGE_PNG_VALUE,
                                        new byte[]{1, 2, 3}
                                ))
                                .session(claimantSession)
                )
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.messageType").value("IMAGE"))
                .andExpect(jsonPath("$.imageUrl").isNotEmpty())
                .andReturn();
        String imageUrl = JsonPath.read(
                imageResult.getResponse().getContentAsString(),
                "$.imageUrl"
        );
        org.junit.jupiter.api.Assertions.assertTrue(
                imageUrl.startsWith("/uploads/")
        );

        mockMvc.perform(get("/api/messages/conversations")
                        .session(ownerSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].unreadCount").value(1))
                .andExpect(jsonPath("$[0].latestMessage").value("[图片]"));

        mockMvc.perform(
                        multipart("/api/claims/{id}/messages/images", claimId)
                                .file(new MockMultipartFile(
                                        "image",
                                        "blocked.png",
                                        MediaType.IMAGE_PNG_VALUE,
                                        new byte[]{4, 5, 6}
                                ))
                                .session(outsiderSession)
                )
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("无权查看该会话"));

        Long pendingItemId = createFoundItem(ownerSession, "捡到一张校园卡");
        Long pendingClaimId = createClaim(
                pendingItemId,
                outsiderSession,
                "校园卡是蓝色的"
        );
        mockMvc.perform(get("/api/claims/{id}/messages", pendingClaimId)
                        .session(outsiderSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        mockMvc.perform(post("/api/claims/{id}/messages", pendingClaimId)
                        .session(outsiderSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"content": "这条消息不应发送成功"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("认领通过后才能发送站内消息"));
    }

    private Long createFoundItem(
            MockHttpSession session,
            String title
    ) throws Exception {
        String eventTime = LocalDateTime.now()
                .minusHours(1)
                .format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
        MvcResult result = mockMvc.perform(multipart("/api/items")
                        .param("title", title)
                        .param("description", "测试拾取物品")
                        .param("type", "FOUND")
                        .param("category", "ELECTRONICS")
                        .param("color", "黑色")
                        .param("location", "图书馆")
                        .param("eventTime", eventTime)
                        .param("questions", "物品有什么特征？")
                        .session(session))
                .andExpect(status().isCreated())
                .andReturn();
        Long itemId = number(result, "$.id");
        itemIds.add(itemId);
        return itemId;
    }

    private Long createClaim(
            Long itemId,
            MockHttpSession session,
            String answer
    ) throws Exception {
        MvcResult questions = mockMvc.perform(
                        get("/api/items/{id}/claim-questions", itemId)
                                .session(session)
                )
                .andExpect(status().isOk())
                .andReturn();
        Integer questionId = JsonPath.read(
                questions.getResponse().getContentAsString(),
                "$[0].id"
        );

        MvcResult result = mockMvc.perform(post("/api/items/{id}/claims", itemId)
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "answers": [
                                    {"questionId": %d, "answerText": "%s"}
                                  ]
                                }
                                """.formatted(questionId, answer)))
                .andExpect(status().isCreated())
                .andReturn();
        Long claimId = number(result, "$.id");
        claimIds.add(claimId);
        return claimId;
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
                .substring(0, 8);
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
