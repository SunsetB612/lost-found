package com.ecnu.lostfound.repository;

import com.ecnu.lostfound.domain.entity.Item;
import com.ecnu.lostfound.domain.enums.ItemStatus;
import com.ecnu.lostfound.domain.enums.ItemType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

public interface ItemRepository
        extends JpaRepository<Item, Long>, JpaSpecificationExecutor<Item> {

    List<Item> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<Item> findByTypeAndStatusOrderByCreatedAtDesc(ItemType type, ItemStatus status);
}
