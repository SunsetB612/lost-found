package com.ecnu.lostfound.domain.entity;

import com.ecnu.lostfound.domain.enums.ItemStatus;
import com.ecnu.lostfound.domain.enums.ItemType;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(
        name = "items",
        indexes = {
                @Index(name = "idx_items_user", columnList = "user_id"),
                @Index(name = "idx_items_type_status", columnList = "type,status"),
                @Index(name = "idx_items_category", columnList = "category"),
                @Index(name = "idx_items_location", columnList = "location"),
                @Index(name = "idx_items_event_time", columnList = "event_time")
        }
)
public class Item extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "user_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_items_user")
    )
    private User user;

    @Column(nullable = false, length = 50)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ItemType type;

    @Column(nullable = false, length = 50)
    private String category;

    @Column(length = 30)
    private String color;

    @Column(nullable = false, length = 100)
    private String location;

    @Column(name = "event_time", nullable = false)
    private LocalDateTime eventTime;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ItemStatus status = ItemStatus.OPEN;

    @OneToMany(mappedBy = "item", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ItemQuestion> questions = new ArrayList<>();

    @OneToMany(mappedBy = "item", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ItemImage> images = new ArrayList<>();

    public static Item create(User user) {
        Item item = new Item();
        item.user = user;
        item.status = ItemStatus.OPEN;
        return item;
    }
}
