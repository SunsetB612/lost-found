package com.ecnu.lostfound.item;

import com.ecnu.lostfound.domain.enums.ItemStatus;
import com.ecnu.lostfound.domain.enums.ItemType;
import com.ecnu.lostfound.item.dto.ItemForm;
import com.ecnu.lostfound.item.dto.ItemResponse;
import com.ecnu.lostfound.web.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/items")
@RequiredArgsConstructor
public class ItemController {

    private final ItemService itemService;

    @GetMapping
    public PageResponse<ItemResponse> search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) ItemType type,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String location,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate eventDate,
            @RequestParam(required = false) ItemStatus status,
            @RequestParam(defaultValue = "false") boolean includeClaiming,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return itemService.search(
                q,
                type,
                category,
                location,
                eventDate,
                status,
                includeClaiming,
                page,
                size
        );
    }

    @GetMapping("/mine")
    public List<ItemResponse> mine(Authentication authentication) {
        return itemService.getMine(authentication.getName());
    }

    @GetMapping("/{itemId}")
    public ItemResponse detail(
            @PathVariable Long itemId,
            Authentication authentication
    ) {
        String username = authentication == null ? null : authentication.getName();
        return itemService.getDetail(itemId, username);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ItemResponse create(
            @Valid @ModelAttribute ItemForm form,
            @RequestPart(value = "image", required = false) MultipartFile image,
            @RequestPart(value = "images", required = false) List<MultipartFile> images,
            Authentication authentication
    ) {
        return itemService.create(
                form,
                mergeImages(image, images),
                authentication.getName()
        );
    }

    @PutMapping(
            path = "/{itemId}",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ItemResponse update(
            @PathVariable Long itemId,
            @Valid @ModelAttribute ItemForm form,
            @RequestPart(value = "image", required = false) MultipartFile image,
            @RequestPart(value = "images", required = false) List<MultipartFile> images,
            Authentication authentication
    ) {
        return itemService.update(
                itemId,
                form,
                mergeImages(image, images),
                authentication.getName()
        );
    }

    @PostMapping("/{itemId}/close")
    public ItemResponse close(
            @PathVariable Long itemId,
            Authentication authentication
    ) {
        return itemService.close(itemId, authentication.getName());
    }

    @PostMapping("/{itemId}/resolve")
    public ItemResponse resolve(
            @PathVariable Long itemId,
            Authentication authentication
    ) {
        return itemService.resolve(itemId, authentication.getName());
    }

    @PostMapping("/{itemId}/reopen")
    public ItemResponse reopen(
            @PathVariable Long itemId,
            Authentication authentication
    ) {
        return itemService.reopen(itemId, authentication.getName());
    }

    private List<MultipartFile> mergeImages(
            MultipartFile legacyImage,
            List<MultipartFile> images
    ) {
        List<MultipartFile> uploads = new ArrayList<>();
        if (images != null) {
            uploads.addAll(images);
        }
        if (legacyImage != null) {
            uploads.add(0, legacyImage);
        }
        return uploads;
    }
}
