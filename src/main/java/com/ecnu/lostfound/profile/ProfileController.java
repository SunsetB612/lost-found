package com.ecnu.lostfound.profile;

import com.ecnu.lostfound.profile.dto.UpdateUsernameRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;

    @GetMapping
    public ProfileResponse getProfile(Authentication authentication) {
        return profileService.getProfile(authentication.getName());
    }

    @PutMapping("/username")
    public ProfileResponse updateUsername(
            @Valid @RequestBody UpdateUsernameRequest request,
            Authentication authentication
    ) {
        return profileService.updateUsername(
                authentication.getName(),
                request.username()
        );
    }

    @PostMapping(
            path = "/avatar",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ProfileResponse updateAvatar(
            @RequestPart("avatar") MultipartFile avatar,
            Authentication authentication
    ) {
        return profileService.updateAvatar(authentication.getName(), avatar);
    }

}
