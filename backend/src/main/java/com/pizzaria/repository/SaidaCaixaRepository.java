package com.pizzaria.repository;

import com.pizzaria.entity.SaidaCaixa;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SaidaCaixaRepository extends JpaRepository<SaidaCaixa, UUID> {

    List<SaidaCaixa> findByCaixaIdOrderByRegistradaEmAsc(UUID caixaId);
}
