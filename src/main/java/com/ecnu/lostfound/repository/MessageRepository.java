package com.ecnu.lostfound.repository;

import com.ecnu.lostfound.domain.entity.Message;
import com.ecnu.lostfound.domain.enums.ClaimStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MessageRepository extends JpaRepository<Message, Long> {

    List<Message> findByClaimRequestIdOrderByCreatedAtAsc(Long claimRequestId);

    List<Message> findByClaimRequestIdAndReceiverIdAndReadAtIsNull(
            Long claimRequestId,
            Long receiverId
    );

    long countByClaimRequestIdAndReceiverIdAndReadAtIsNull(
            Long claimRequestId,
            Long receiverId
    );

    @Query("""
            select count(message)
            from Message message
            where message.receiver.id = :receiverId
              and message.readAt is null
              and message.claimRequest.status = :status
            """)
    long countUnreadForReceiver(
            @Param("receiverId") Long receiverId,
            @Param("status") ClaimStatus status
    );

    Optional<Message> findTopByClaimRequestIdOrderByCreatedAtDesc(
            Long claimRequestId
    );
}
