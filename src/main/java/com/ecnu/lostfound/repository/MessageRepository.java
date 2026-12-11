package com.ecnu.lostfound.repository;

import com.ecnu.lostfound.domain.entity.Message;
import com.ecnu.lostfound.domain.enums.MessageType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MessageRepository extends JpaRepository<Message, Long> {

    List<Message> findByClaimRequestIdOrderByCreatedAtAsc(Long claimRequestId);

    List<Message> findByClaimRequestIdAndMessageTypeNotOrderByCreatedAtAsc(
            Long claimRequestId,
            MessageType messageType
    );

    List<Message> findByClaimRequestIdAndReceiverIdAndReadAtIsNull(
            Long claimRequestId,
            Long receiverId
    );

    List<Message> findByClaimRequestIdAndReceiverIdAndMessageTypeNotAndReadAtIsNull(
            Long claimRequestId,
            Long receiverId,
            MessageType messageType
    );

    long countByClaimRequestIdAndReceiverIdAndReadAtIsNull(
            Long claimRequestId,
            Long receiverId
    );

    long countByClaimRequestIdAndReceiverIdAndMessageTypeNotAndReadAtIsNull(
            Long claimRequestId,
            Long receiverId,
            MessageType messageType
    );

    @Query("""
            select count(message)
            from Message message
            where message.receiver.id = :receiverId
              and message.readAt is null
            """)
    long countUnreadForReceiver(
            @Param("receiverId") Long receiverId
    );

    boolean existsByClaimRequestId(Long claimRequestId);

    Optional<Message> findTopByClaimRequestIdOrderByCreatedAtDesc(
            Long claimRequestId
    );

    Optional<Message> findTopByClaimRequestIdAndMessageTypeNotOrderByCreatedAtDesc(
            Long claimRequestId,
            MessageType messageType
    );

    List<Message> findByReceiverIdAndMessageTypeOrderByCreatedAtAsc(
            Long receiverId,
            MessageType messageType
    );

    List<Message> findByReceiverIdAndMessageTypeAndReadAtIsNull(
            Long receiverId,
            MessageType messageType
    );
}
