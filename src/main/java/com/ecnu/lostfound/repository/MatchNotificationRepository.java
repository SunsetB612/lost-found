package com.ecnu.lostfound.repository;

import com.ecnu.lostfound.domain.entity.MatchNotification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface MatchNotificationRepository
        extends JpaRepository<MatchNotification, Long> {

    List<MatchNotification> findByRecipientIdOrderByCreatedAtDesc(
            Long recipientId
    );

    List<MatchNotification> findByRecipientIdAndReadAtIsNull(Long recipientId);

    List<MatchNotification> findByRecipientIdAndReadAtIsNullOrderByCreatedAtDesc(
            Long recipientId
    );

    long countByRecipientIdAndReadAtIsNull(Long recipientId);

    @Transactional
    void deleteByRecipientId(Long recipientId);

    @Transactional
    void deleteBySourceItemId(Long sourceItemId);
}
