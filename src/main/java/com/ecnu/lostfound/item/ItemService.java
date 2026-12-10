package com.ecnu.lostfound.item;

import com.ecnu.lostfound.domain.entity.Item;
import com.ecnu.lostfound.domain.entity.ItemQuestion;
import com.ecnu.lostfound.domain.entity.User;
import com.ecnu.lostfound.domain.enums.ItemStatus;
import com.ecnu.lostfound.domain.enums.ItemType;
import com.ecnu.lostfound.file.ImageStorageService;
import com.ecnu.lostfound.item.dto.ItemForm;
import com.ecnu.lostfound.item.dto.ItemResponse;
import com.ecnu.lostfound.repository.ItemRepository;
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

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class ItemService {

    private final ItemRepository itemRepository;
    private final UserRepository userRepository;
    private final ImageStorageService imageStorageService;

    @Transactional
    public ItemResponse create(
            ItemForm form,
            MultipartFile image,
            String username
    ) {
        User user = getUser(username);
        validateQuestions(form);

        String imageUrl = imageStorageService.store(image);
        Item item = Item.create(user);
        applyForm(item, form);
        item.setImageUrl(imageUrl);

        try {
            Item saved = itemRepository.save(item);
            return ItemResponse.from(saved, true);
        } catch (RuntimeException exception) {
            imageStorageService.delete(imageUrl);
            throw exception;
        }
    }

    @Transactional
    public ItemResponse update(
            Long itemId,
            ItemForm form,
            MultipartFile image,
            String username
    ) {
        Item item = getOwnedItem(itemId, username);
        validateQuestions(form);

        String previousImageUrl = item.getImageUrl();
        String newImageUrl = imageStorageService.store(image);
        applyForm(item, form);
        if (newImageUrl != null) {
            item.setImageUrl(newImageUrl);
        }

        Item saved = itemRepository.save(item);
        if (newImageUrl != null) {
            imageStorageService.delete(previousImageUrl);
        }
        return ItemResponse.from(saved, true);
    }

    @Transactional(readOnly = true)
    public PageResponse<ItemResponse> search(
            String keyword,
            ItemType type,
            String category,
            String location,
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
    public ItemResponse getDetail(Long itemId, String currentUsername) {
        Item item = itemRepository.findById(itemId)
                .orElseThrow(() -> new IllegalArgumentException("物品不存在"));
        boolean owner = currentUsername != null
                && item.getUser().getUsername().equals(currentUsername);
        return ItemResponse.from(item, owner);
    }

    @Transactional(readOnly = true)
    public List<ItemResponse> getMine(String username) {
        User user = getUser(username);
        return itemRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(item -> ItemResponse.from(item, true))
                .toList();
    }

    @Transactional
    public ItemResponse close(Long itemId, String username) {
        Item item = getOwnedItem(itemId, username);
        item.setStatus(ItemStatus.CLOSED);
        return ItemResponse.from(itemRepository.save(item), true);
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

    private Item getOwnedItem(Long itemId, String username) {
        Item item = itemRepository.findById(itemId)
                .orElseThrow(() -> new IllegalArgumentException("物品不存在"));
        if (!item.getUser().getUsername().equals(username)) {
            throw new IllegalArgumentException("只能操作自己发布的物品");
        }
        return item;
    }

    private User getUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("用户不存在"));
    }

    private Specification<Item> buildSpecification(
            String keyword,
            ItemType type,
            String category,
            String location,
            ItemStatus status,
            boolean includeClaiming
    ) {
        return (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();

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
            if (status != null) {
                if (status == ItemStatus.OPEN && includeClaiming) {
                    predicates.add(root.get("status").in(
                            ItemStatus.OPEN,
                            ItemStatus.CLAIMING,
                            ItemStatus.AWAITING_RETURN
                    ));
                } else {
                    predicates.add(builder.equal(root.get("status"), status));
                }
            }
            if (StringUtils.hasText(keyword)) {
                String pattern = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(builder.or(
                        builder.like(builder.lower(root.get("title")), pattern),
                        builder.like(builder.lower(root.get("description")), pattern),
                        builder.like(builder.lower(root.get("location")), pattern)
                ));
            }

            return builder.and(predicates.toArray(Predicate[]::new));
        };
    }

    private String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
