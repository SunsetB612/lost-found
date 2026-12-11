package com.ecnu.lostfound.item;

import com.ecnu.lostfound.domain.entity.Item;
import com.ecnu.lostfound.domain.entity.ItemImage;
import com.ecnu.lostfound.domain.entity.ItemQuestion;
import com.ecnu.lostfound.domain.entity.ClaimRequest;
import com.ecnu.lostfound.domain.entity.User;
import com.ecnu.lostfound.domain.enums.ClaimStatus;
import com.ecnu.lostfound.domain.enums.ItemStatus;
import com.ecnu.lostfound.domain.enums.ItemType;
import com.ecnu.lostfound.file.ImageStorageService;
import com.ecnu.lostfound.item.dto.ItemForm;
import com.ecnu.lostfound.item.dto.ItemResponse;
import com.ecnu.lostfound.matching.ItemMatchingService;
import com.ecnu.lostfound.repository.ItemRepository;
import com.ecnu.lostfound.repository.ClaimRequestRepository;
import com.ecnu.lostfound.repository.UserRepository;
import com.ecnu.lostfound.web.PageResponse;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class ItemService {

    private final ItemRepository itemRepository;
    private final ClaimRequestRepository claimRepository;
    private final UserRepository userRepository;
    private final ImageStorageService imageStorageService;
    private final ItemMatchingService itemMatchingService;

    @Transactional
    public ItemResponse create(
            ItemForm form,
            List<MultipartFile> images,
            String email
    ) {
        User user = getUser(email);
        validateQuestions(form);

        List<String> imageUrls = storeImages(images);
        Item item = Item.create(user);
        applyForm(item, form);
        replaceImages(item, imageUrls);

        try {
            Item saved = itemRepository.save(item);
            itemMatchingService.recomputeForItem(saved);
            return ItemResponse.from(saved, true);
        } catch (RuntimeException exception) {
            imageUrls.forEach(imageStorageService::delete);
            throw exception;
        }
    }

    @Transactional
    public ItemResponse update(
            Long itemId,
            ItemForm form,
            List<MultipartFile> images,
            String email
    ) {
        Item item = getOwnedItem(itemId, email);
        if (item.getStatus() != ItemStatus.OPEN) {
            throw new IllegalArgumentException("只有进行中的信息可以修改");
        }
        validateQuestions(form);

        List<String> previousImageUrls = existingImageUrls(item);
        boolean retainedImagesSpecified =
                Boolean.TRUE.equals(form.getImagesSpecified());
        List<String> retainedImageUrls = !retainedImagesSpecified
                ? previousImageUrls
                : form.getRetainedImageUrls() == null
                        ? List.of()
                        : form.getRetainedImageUrls().stream().distinct().toList();
        if (!previousImageUrls.containsAll(retainedImageUrls)) {
            throw new IllegalArgumentException("包含不属于当前物品的图片");
        }
        List<String> newImageUrls = storeImages(images);
        List<String> finalImageUrls = new ArrayList<>(retainedImageUrls);
        finalImageUrls.addAll(newImageUrls);
        if (finalImageUrls.size() > 5) {
            newImageUrls.forEach(imageStorageService::delete);
            throw new IllegalArgumentException("最多上传 5 张图片");
        }

        boolean imagesChanged = !newImageUrls.isEmpty()
                || (retainedImagesSpecified
                        && !retainedImageUrls.equals(previousImageUrls));
        applyForm(item, form);
        if (imagesChanged) {
            replaceImages(item, finalImageUrls);
        }

        try {
            Item saved = itemRepository.save(item);
            itemMatchingService.recomputeForItem(saved);
            previousImageUrls.stream()
                    .filter(imageUrl -> !finalImageUrls.contains(imageUrl))
                    .forEach(imageStorageService::delete);
            return ItemResponse.from(saved, true);
        } catch (RuntimeException exception) {
            newImageUrls.forEach(imageStorageService::delete);
            throw exception;
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<ItemResponse> search(
            String keyword,
            ItemType type,
            String category,
            String location,
            LocalDate eventDate,
            ItemStatus status,
            boolean includeClaiming,
            int page,
            int size
    ) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);
        Specification<Item> specification = buildSpecification(
                keyword,
                type,
                category,
                location,
                eventDate,
                status,
                includeClaiming
        );
        Page<Item> result = itemRepository.findAll(
                specification,
                PageRequest.of(
                        safePage,
                        safeSize,
                        Sort.by(Sort.Direction.DESC, "createdAt")
                )
        );
        return PageResponse.from(
                result,
                item -> ItemResponse.from(item, false)
        );
    }

    @Transactional(readOnly = true)
    public ItemResponse getDetail(Long itemId, String currentEmail) {
        Item item = itemRepository.findById(itemId)
                .orElseThrow(() -> new IllegalArgumentException("物品不存在"));
        boolean owner = currentEmail != null
                && item.getUser().getEmail().equals(currentEmail);
        if (!owner && item.getStatus() == ItemStatus.CLOSED) {
            throw new IllegalArgumentException("物品不存在或已关闭");
        }
        if (currentEmail == null) {
            return ItemResponse.from(item, owner);
        }

        User currentUser = getUser(currentEmail);
        int claimAttemptCount = (int) claimRepository
                .countByItemAndClaimant(itemId, currentUser.getId());
        List<ClaimRequest> claimHistory = claimRepository
                .findByItemAndClaimantOrderByLatest(
                        itemId,
                        currentUser.getId()
                );
        ClaimRequest latestClaim = claimHistory.isEmpty()
                ? null
                : claimHistory.get(0);
        return ItemResponse.from(
                item,
                owner,
                latestClaim == null ? null : latestClaim.getId(),
                latestClaim == null ? null : latestClaim.getStatus(),
                claimAttemptCount
        );
    }

    @Transactional(readOnly = true)
    public List<ItemResponse> getMine(String email) {
        User user = getUser(email);
        return itemRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(item -> ItemResponse.from(item, true))
                .toList();
    }

    @Transactional
    public ItemResponse close(Long itemId, String email) {
        Item item = getOwnedItem(itemId, email);
        if (item.getStatus() == ItemStatus.RESOLVED) {
            throw new IllegalArgumentException("已完成的信息不能关闭");
        }
        item.setStatus(ItemStatus.CLOSED);
        Item saved = itemRepository.save(item);
        itemMatchingService.removeForItem(
                saved,
                saved.getUser().getId()
        );
        return ItemResponse.from(saved, true);
    }

    @Transactional
    public ItemResponse resolve(Long itemId, String email) {
        Item item = getOwnedItem(itemId, email);
        if (item.getType() != ItemType.LOST) {
            throw new IllegalArgumentException("只有遗失信息可以标记为已找回");
        }
        if (item.getStatus() == ItemStatus.CLOSED) {
            throw new IllegalArgumentException("已关闭的信息不能标记为已找回");
        }
        item.setStatus(ItemStatus.RESOLVED);
        Item saved = itemRepository.save(item);
        itemMatchingService.removeForItem(
                saved,
                saved.getUser().getId()
        );
        return ItemResponse.from(saved, true);
    }

    @Transactional
    public ItemResponse reopen(Long itemId, String email) {
        Item item = getOwnedItem(itemId, email);
        if (item.getStatus() != ItemStatus.CLOSED) {
            throw new IllegalArgumentException("只有已关闭的信息可以恢复");
        }
        boolean approvedClaim = claimRepository.existsByFoundItemIdAndStatus(
                itemId,
                ClaimStatus.APPROVED
        );
        if (approvedClaim) {
            throw new IllegalArgumentException("该信息已有通过的认领，不能恢复");
        }

        boolean pendingClaim = claimRepository.existsByFoundItemIdAndStatus(
                itemId,
                ClaimStatus.PENDING
        );
        item.setStatus(pendingClaim ? ItemStatus.CLAIMING : ItemStatus.OPEN);
        Item saved = itemRepository.save(item);
        if (saved.getStatus() == ItemStatus.OPEN) {
            itemMatchingService.recomputeForItem(saved);
        }
        return ItemResponse.from(saved, true);
    }

    private void applyForm(Item item, ItemForm form) {
        item.setTitle(form.getTitle().trim());
        item.setDescription(form.getDescription().trim());
        item.setType(form.getType());
        item.setCategory(form.getCategory().trim().toUpperCase(Locale.ROOT));
        item.setColor(trimToNull(form.getColor()));
        item.setLocation(form.getLocation().trim());
        item.setEventTime(form.getEventTime());
        replaceQuestions(item, form);
    }

    private void replaceQuestions(Item item, ItemForm form) {
        item.getQuestions().clear();
        if (form.getType() != ItemType.FOUND || form.getQuestions() == null) {
            return;
        }

        int sortOrder = 0;
        for (String questionText : form.getQuestions()) {
            if (!StringUtils.hasText(questionText)) {
                continue;
            }
            ItemQuestion question = ItemQuestion.create(questionText.trim(), sortOrder++);
            question.setItem(item);
            item.getQuestions().add(question);
        }
    }

    private List<String> storeImages(List<MultipartFile> images) {
        if (images != null && images.size() > 5) {
            throw new IllegalArgumentException("最多上传 5 张图片");
        }

        List<String> imageUrls = new ArrayList<>();
        try {
            if (images != null) {
                for (MultipartFile image : images) {
                    if (image == null || image.isEmpty()) {
                        continue;
                    }
                    String imageUrl = imageStorageService.store(image);
                    if (imageUrl != null) {
                        imageUrls.add(imageUrl);
                    }
                }
            }
            return imageUrls;
        } catch (RuntimeException exception) {
            imageUrls.forEach(imageStorageService::delete);
            throw exception;
        }
    }

    private void replaceImages(Item item, List<String> imageUrls) {
        item.getImages().clear();
        for (int index = 0; index < imageUrls.size(); index++) {
            ItemImage image = ItemImage.create(imageUrls.get(index), index);
            image.setItem(item);
            item.getImages().add(image);
        }
        item.setImageUrl(imageUrls.isEmpty() ? null : imageUrls.get(0));
    }

    private List<String> existingImageUrls(Item item) {
        List<String> imageUrls = item.getImages().stream()
                .sorted((left, right) ->
                        Integer.compare(left.getSortOrder(), right.getSortOrder()))
                .map(ItemImage::getImageUrl)
                .toList();
        if (!imageUrls.isEmpty()) {
            return imageUrls;
        }
        return item.getImageUrl() == null
                ? List.of()
                : List.of(item.getImageUrl());
    }

    private void validateQuestions(ItemForm form) {
        if (form.getType() == ItemType.FOUND) {
            long questionCount = form.getQuestions() == null
                    ? 0
                    : form.getQuestions().stream()
                            .filter(StringUtils::hasText)
                            .count();
            if (questionCount == 0) {
                throw new IllegalArgumentException("发布招领信息时至少需要一个验证问题");
            }
        }
    }

    private Item getOwnedItem(Long itemId, String email) {
        Item item = itemRepository.findById(itemId)
                .orElseThrow(() -> new IllegalArgumentException("物品不存在"));
        if (!item.getUser().getEmail().equals(email)) {
            throw new IllegalArgumentException("只能操作自己发布的物品");
        }
        return item;
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("用户不存在"));
    }

    private Specification<Item> buildSpecification(
            String keyword,
            ItemType type,
            String category,
            String location,
            LocalDate eventDate,
            ItemStatus status,
            boolean includeClaiming
    ) {
        return (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(builder.notEqual(
                    root.get("status"),
                    ItemStatus.CLOSED
            ));

            if (type != null) {
                predicates.add(builder.equal(root.get("type"), type));
            }
            if (StringUtils.hasText(category)) {
                predicates.add(builder.equal(
                        root.get("category"),
                        category.trim().toUpperCase(Locale.ROOT)
                ));
            }
            if (StringUtils.hasText(location)) {
                predicates.add(builder.equal(root.get("location"), location.trim()));
            }
            if (eventDate != null) {
                predicates.add(builder.and(
                        builder.greaterThanOrEqualTo(
                                root.get("eventTime"),
                                eventDate.atStartOfDay()
                        ),
                        builder.lessThan(
                                root.get("eventTime"),
                                eventDate.plusDays(1).atStartOfDay()
                        )
                ));
            }
            if (status != null) {
                if (status == ItemStatus.OPEN && includeClaiming) {
                    predicates.add(root.get("status").in(
                            ItemStatus.OPEN,
                            ItemStatus.CLAIMING
                    ));
                } else {
                    predicates.add(builder.equal(root.get("status"), status));
                }
            }
            if (StringUtils.hasText(keyword)) {
                String pattern = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
                Predicate textMatch = builder.or(
                        builder.like(builder.lower(root.get("title")), pattern),
                        builder.like(builder.lower(root.get("description")), pattern),
                        builder.like(builder.lower(root.get("location")), pattern)
                );
                predicates.add(textMatch);
            }

            return builder.and(predicates.toArray(Predicate[]::new));
        };
    }

    private String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
