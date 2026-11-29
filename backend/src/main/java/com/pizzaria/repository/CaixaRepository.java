package com.pizzaria.repository;

import com.pizzaria.entity.Caixa;
import com.pizzaria.entity.StatusCaixa;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CaixaRepository extends JpaRepository<Caixa, UUID> {

    Optional<Caixa> findByStatus(StatusCaixa status);

    boolean existsByStatus(StatusCaixa status);

    List<Caixa> findByStatusOrderByAbertoEmDesc(StatusCaixa status);
}
