package com.ecnu.lostfound.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(
        name = "claim_answers",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_claim_answers_claim_question",
                columnNames = {"claim_request_id", "item_question_id"}
        ),
        indexes = {
                @Index(name = "idx_claim_answers_claim", columnList = "claim_request_id"),
                @Index(name = "idx_claim_answers_question", columnList = "item_question_id")
        }
)
public class ClaimAnswer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "claim_request_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_claim_answers_claim")
    )
    private ClaimRequest claimRequest;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "item_question_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_claim_answers_question")
    )
    private ItemQuestion itemQuestion;

    @Column(name = "answer_text", nullable = false, columnDefinition = "TEXT")
    private String answerText;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public static ClaimAnswer create(
            ItemQuestion itemQuestion,
            String answerText
    ) {
        ClaimAnswer answer = new ClaimAnswer();
        answer.itemQuestion = itemQuestion;
        answer.answerText = answerText;
        return answer;
    }
}
