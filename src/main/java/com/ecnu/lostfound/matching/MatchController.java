package com.ecnu.lostfound.matching;

import com.ecnu.lostfound.matching.dto.MatchGroupResponse;
import com.ecnu.lostfound.matching.dto.MatchUpdateNotificationResponse;
import com.ecnu.lostfound.matching.dto.MatchUnreadCountResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/matches")
@RequiredArgsConstructor
public class MatchController {

    private final ItemMatchingService itemMatchingService;

    @GetMapping
    public List<MatchGroupResponse> groups(
            @RequestParam(required = false) Long ownItemId,
            Authentication authentication
    ) {
        return itemMatchingService.getGroups(
                authentication.getName(),
                ownItemId
        );
    }

    @GetMapping("/unread-count")
    public MatchUnreadCountResponse unreadCount(Authentication authentication) {
        return new MatchUnreadCountResponse(
                itemMatchingService.getUnreadCount(authentication.getName())
        );
    }

    @PostMapping("/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(Authentication authentication) {
        itemMatchingService.markVisibleMatchesRead(authentication.getName());
    }

    @GetMapping("/notifications")
    public List<MatchUpdateNotificationResponse> notifications(
            Authentication authentication
    ) {
        return itemMatchingService.getUpdateNotifications(
                authentication.getName()
        );
    }

    @PostMapping("/{matchId}/dismiss")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void dismiss(
            @PathVariable Long matchId,
            Authentication authentication
    ) {
        itemMatchingService.dismiss(matchId, authentication.getName());
    }
}
