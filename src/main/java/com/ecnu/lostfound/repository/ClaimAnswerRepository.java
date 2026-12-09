package com.ecnu.lostfound.repository;

import com.ecnu.lostfound.domain.entity.ClaimAnswer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ClaimAnswerRepository extends JpaRepository<ClaimAnswer, Long> {

    List<ClaimAnswer> findByClaimRequestIdOrderByItemQuestionIdAsc(Long claimRequestId);
}
