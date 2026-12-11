package com.ecnu.lostfound.claim;

import com.ecnu.lostfound.claim.dto.ClaimCreateRequest;
import com.ecnu.lostfound.claim.dto.ClaimDecisionRequest;
import com.ecnu.lostfound.claim.dto.ClaimQuestionResponse;
import com.ecnu.lostfound.claim.dto.ClaimResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ClaimController {

    private final ClaimService claimService;

    @GetMapping("/items/{itemId}/claim-questions")
    public List<ClaimQuestionResponse> questions(
            @PathVariable Long itemId,
            Authentication authentication
    ) {
        return claimService.getClaimQuestions(itemId, authentication.getName());
    }

    @PostMapping("/items/{itemId}/claims")
    @ResponseStatus(HttpStatus.CREATED)
    public ClaimResponse create(
            @PathVariable Long itemId,
            @Valid @RequestBody ClaimCreateRequest request,
            Authentication authentication
    ) {
        return claimService.create(itemId, request, authentication.getName());
    }

    @GetMapping("/claims/mine")
    public List<ClaimResponse> mine(Authentication authentication) {
        return claimService.getMine(authentication.getName());
    }

    @GetMapping("/claims/received")
    public List<ClaimResponse> received(Authentication authentication) {
        return claimService.getReceived(authentication.getName());
    }

    @GetMapping("/claims/{claimId}")
    public ClaimResponse detail(
            @PathVariable Long claimId,
            Authentication authentication
    ) {
        return claimService.getDetail(claimId, authentication.getName());
    }

    @PutMapping("/claims/{claimId}")
    public ClaimResponse update(
            @PathVariable Long claimId,
            @Valid @RequestBody ClaimCreateRequest request,
            Authentication authentication
    ) {
        return claimService.update(claimId, request, authentication.getName());
    }

    @PostMapping("/claims/{claimId}/approve")
    public ClaimResponse approve(
            @PathVariable Long claimId,
            Authentication authentication
    ) {
        return claimService.approve(claimId, authentication.getName());
    }

    @PostMapping("/claims/{claimId}/reject")
    public ClaimResponse reject(
            @PathVariable Long claimId,
            @Valid @RequestBody(required = false) ClaimDecisionRequest request,
            Authentication authentication
    ) {
        String reason = request == null ? null : request.reason();
        return claimService.reject(claimId, reason, authentication.getName());
    }

    @PostMapping("/claims/{claimId}/cancel")
    public ClaimResponse cancel(
            @PathVariable Long claimId,
            Authentication authentication
    ) {
        return claimService.cancel(claimId, authentication.getName());
    }
}
