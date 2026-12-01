package com.solvad.backend.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByGoogleSubject(String googleSubject);
    boolean existsByEmail(String email);

    @Query("SELECT COALESCE(u.onboardingPromptSeen, false) FROM User u WHERE u.id = :userId")
    boolean hasSeenOnboarding(@Param("userId") UUID userId);
}
