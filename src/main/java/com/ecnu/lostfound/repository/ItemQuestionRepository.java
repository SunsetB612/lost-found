package com.ecnu.lostfound.repository;

import com.ecnu.lostfound.domain.entity.ItemQuestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ItemQuestionRepository extends JpaRepository<ItemQuestion, Long> {

    List<ItemQuestion> findByItemIdOrderByIdAsc(Long itemId);
}
