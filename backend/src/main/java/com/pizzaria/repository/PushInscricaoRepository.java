package com.pizzaria.repository;

import com.pizzaria.entity.PushInscricao;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

public interface PushInscricaoRepository extends JpaRepository<PushInscricao, UUID> {

    Optional<PushInscricao> findByEndpoint(String endpoint);

    @Transactional
    void deleteByEndpoint(String endpoint);
}
