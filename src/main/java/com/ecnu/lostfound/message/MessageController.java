package com.ecnu.lostfound.message;

import com.ecnu.lostfound.message.dto.ConversationResponse;
import com.ecnu.lostfound.message.dto.MessageCreateRequest;
import com.ecnu.lostfound.message.dto.MessageResponse;
import com.ecnu.lostfound.message.dto.SystemNotificationResponse;
import com.ecnu.lostfound.message.dto.UnreadCountResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class MessageController {

    private final MessageService messageService;

    @GetMapping("/messages/conversations")
    public List<ConversationResponse> conversations(
            Authentication authentication
    ) {
        return messageService.getConversations(authentication.getName());
    }

    @GetMapping("/messages/unread-count")
    public UnreadCountResponse unreadCount(Authentication authentication) {
        return new UnreadCountResponse(
                messageService.getUnreadCount(authentication.getName())
        );
    }

    @GetMapping("/messages/system")
    public List<SystemNotificationResponse> systemNotifications(
            Authentication authentication
    ) {
        return messageService.getSystemNotifications(authentication.getName());
    }

    @PostMapping("/messages/system/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markSystemNotificationsRead(Authentication authentication) {
        messageService.markSystemNotificationsRead(authentication.getName());
    }

    @GetMapping("/claims/{claimId}/messages")
    public List<MessageResponse> messages(
            @PathVariable Long claimId,
            Authentication authentication
    ) {
        return messageService.getMessages(claimId, authentication.getName());
    }

    @PostMapping("/claims/{claimId}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageResponse send(
            @PathVariable Long claimId,
            @Valid @RequestBody MessageCreateRequest request,
            Authentication authentication
    ) {
        return messageService.send(
                claimId,
                request.content(),
                authentication.getName()
        );
    }

    @PostMapping(
            path = "/claims/{claimId}/messages/images",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @ResponseStatus(HttpStatus.CREATED)
    public MessageResponse sendImage(
            @PathVariable Long claimId,
            @RequestPart("image") MultipartFile image,
            Authentication authentication
    ) {
        return messageService.sendImage(
                claimId,
                image,
                authentication.getName()
        );
    }

    @PostMapping("/claims/{claimId}/messages/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(
            @PathVariable Long claimId,
            Authentication authentication
    ) {
        messageService.markRead(claimId, authentication.getName());
    }
}
