package com.ecnu.lostfound.matching;

import com.ecnu.lostfound.repository.ItemMatchRepository;
import com.ecnu.lostfound.repository.ItemRepository;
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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class MatchFlowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ItemRepository itemRepository;

    @Autowired
    private ItemMatchRepository itemMatchRepository;

    @Autowired
    private MatchNotificationRepository matchNotificationRepository;

    @Autowired
    private UserRepository userRepository;

    private final List<String> emails = new ArrayList<>();
    private final List<Long> itemIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long itemId : itemIds) {
            matchNotificationRepository.deleteBySourceItemId(itemId);
            itemMatchRepository.deleteAllForItem(itemId);
            itemRepository.findById(itemId).ifPresent(itemRepository::delete);
        }
        emails.forEach(email -> userRepository.findByEmail(email)
                .ifPresent(user -> {
                    matchNotificationRepository.deleteByRecipientId(user.getId());
                    userRepository.delete(user);
                })
        );
    }

    @Test
    void matchingFindsMirroredCandidatesAndSupportsReadAndDismiss() throws Exception {
        String lostUsername = uniqueUsername("match_lost");
        String foundUsername = uniqueUsername("match_found");
        MockHttpSession lostSession = registerAndLogin(lostUsername);
        MockHttpSession foundSession = registerAndLogin(foundUsername);
        String category = testCategory();

        Long lostItemId = createItem(
                lostSession,
                "LOST",
                category,
                "丢失黑色耳机盒",
                "在教学楼遗失，耳机盒内有一副耳机",
                "教学楼",
                LocalDateTime.now().minusHours(2)
        );
        Long foundItemId = createItem(
                foundSession,
                "FOUND",
                category,
                "捡到黑色耳机盒",
                "教学楼附近捡到，耳机盒外观完好",
                "教学楼附近",
                LocalDateTime.now().minusHours(1)
        );

        MvcResult lostMatches = mockMvc.perform(
                        get("/api/matches")
                                .param("ownItemId", lostItemId.toString())
                                .session(lostSession)
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath(
                        "$[0].candidates[?(@.item.id == " + foundItemId + ")]"
                ).exists())
                .andReturn();

        String lostMatchesBody = lostMatches.getResponse().getContentAsString();
        List<?> scores = JsonPath.read(
                lostMatchesBody,
                "$[0].candidates[?(@.item.id == " + foundItemId + ")].score"
        );
        List<?> matchIds = JsonPath.read(
                lostMatchesBody,
                "$[0].candidates[?(@.item.id == " + foundItemId + ")].matchId"
        );
        assertTrue(((Number) scores.get(0)).intValue() >= 80);
        Long matchId = ((Number) matchIds.get(0)).longValue();

        mockMvc.perform(
                        get("/api/matches")
                                .param("ownItemId", foundItemId.toString())
                                .session(foundSession)
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath(
                        "$[0].candidates[?(@.item.id == " + lostItemId + ")]"
                ).exists());

        mockMvc.perform(get("/api/matches/unread-count").session(lostSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount")
                        .value(greaterThanOrEqualTo(1)));

        mockMvc.perform(post("/api/matches/read").session(lostSession))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/matches/unread-count").session(lostSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0));

        mockMvc.perform(multipart(
                                HttpMethod.PUT,
                                "/api/items/{id}",
                                foundItemId
                        )
                        .param("title", "捡到黑色耳机盒（更新）")
                        .param("description", "教学楼附近捡到，耳机盒外观完好")
                        .param("type", "FOUND")
                        .param("category", category)
                        .param("color", "黑色")
                        .param("location", "教学楼附近")
                        .param("eventTime", LocalDateTime.now()
                                .minusHours(1)
                                .format(DateTimeFormatter.ISO_LOCAL_DATE_TIME))
                        .param("questions", "耳机盒里有什么？")
                        .param("imagesSpecified", "true")
                        .session(foundSession))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/matches/unread-count").session(lostSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0));

        MvcResult refreshedMatches = mockMvc.perform(
                        get("/api/matches")
                                .param("ownItemId", lostItemId.toString())
                                .session(lostSession)
                )
                .andExpect(status().isOk())
                .andReturn();
        List<?> refreshedMatchIds = JsonPath.read(
                refreshedMatches.getResponse().getContentAsString(),
                "$[0].candidates[?(@.item.id == " + foundItemId + ")].matchId"
        );
        matchId = ((Number) refreshedMatchIds.get(0)).longValue();

        mockMvc.perform(post("/api/matches/{id}/dismiss", matchId)
                        .session(lostSession))
                .andExpect(status().isNoContent());
        MvcResult dismissedMatches = mockMvc.perform(
                        get("/api/matches")
                                .param("ownItemId", lostItemId.toString())
                                .session(lostSession)
                )
                .andExpect(status().isOk())
                .andReturn();
        List<?> visibleCandidateIds = JsonPath.read(
                dismissedMatches.getResponse().getContentAsString(),
                "$[*].candidates[*].item.id"
        );
        assertFalse(
                visibleCandidateIds.stream()
                        .map(Number.class::cast)
                        .map(Number::longValue)
                        .anyMatch(foundItemId::equals)
        );
        mockMvc.perform(
                        get("/api/matches")
                                .param("ownItemId", foundItemId.toString())
                                .session(foundSession)
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath(
                        "$[0].candidates[?(@.item.id == " + lostItemId + ")]"
                ).exists());

        mockMvc.perform(post("/api/items/{id}/close", foundItemId)
                        .session(foundSession))
                .andExpect(status().isOk());
        MvcResult matchesAfterClose = mockMvc.perform(
                        get("/api/matches")
                                .param("ownItemId", lostItemId.toString())
                                .session(lostSession)
                )
                .andExpect(status().isOk())
                .andReturn();
        List<?> candidateIdsAfterClose = JsonPath.read(
                matchesAfterClose.getResponse().getContentAsString(),
                "$[*].candidates[*].item.id"
        );
        assertFalse(
                candidateIdsAfterClose.stream()
                        .map(Number.class::cast)
                        .map(Number::longValue)
                        .anyMatch(foundItemId::equals)
        );
    }

    @Test
    void closingMatchedPostCreatesPersistentUpdateNotification() throws Exception {
        String lostUsername = uniqueUsername("notify_lost");
        String foundUsername = uniqueUsername("notify_found");
        MockHttpSession lostSession = registerAndLogin(lostUsername);
        MockHttpSession foundSession = registerAndLogin(foundUsername);
        String category = testCategory();

        createItem(
                lostSession,
                "LOST",
                category,
                "丢失黑色耳机盒",
                "在教学楼遗失，耳机盒内有一副耳机",
                "教学楼",
                LocalDateTime.now().minusHours(2)
        );
        Long foundItemId = createItem(
                foundSession,
                "FOUND",
                category,
                "捡到黑色耳机盒",
                "教学楼附近捡到，耳机盒外观完好",
                "教学楼附近",
                LocalDateTime.now().minusHours(1)
        );

        mockMvc.perform(post("/api/matches/read").session(lostSession))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/matches/unread-count").session(lostSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0));

        mockMvc.perform(post("/api/items/{id}/close", foundItemId)
                        .session(foundSession))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/matches/unread-count").session(lostSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(1));
        mockMvc.perform(get("/api/matches/notifications").session(lostSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].content").value(
                        "捡到黑色耳机盒已关闭，相关匹配线索已更新"
                ));

        mockMvc.perform(post("/api/matches/read").session(lostSession))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/matches/unread-count").session(lostSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0));
        mockMvc.perform(get("/api/matches/notifications").session(lostSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    private Long createItem(
            MockHttpSession session,
            String type,
            String category,
            String title,
            String description,
            String location,
            LocalDateTime eventTime
    ) throws Exception {
        var request = multipart("/api/items")
                .param("title", title)
                .param("description", description)
                .param("type", type)
                .param("category", category)
                .param("color", "黑色")
                .param("location", location)
                .param("eventTime", eventTime.format(
                        DateTimeFormatter.ISO_LOCAL_DATE_TIME
                ))
                .session(session);
        if ("FOUND".equals(type)) {
            request.param("questions", "耳机盒里有什么？");
        }
        MvcResult result = mockMvc.perform(request)
                .andExpect(status().isCreated())
                .andReturn();
        Long itemId = ((Number) JsonPath.read(
                result.getResponse().getContentAsString(),
                "$.id"
        )).longValue();
        itemIds.add(itemId);
        return itemId;
    }

    private MockHttpSession registerAndLogin(String username) throws Exception {
        String email = username + "@example.com";
        emails.add(email);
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

    private String testCategory() {
        return "TEST_" + UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 12);
    }
}
