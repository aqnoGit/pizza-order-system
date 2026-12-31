package com.pizzaria.repository;

import com.pizzaria.entity.EntradaCaixa;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EntradaCaixaRepository extends JpaRepository<EntradaCaixa, UUID> {

    List<EntradaCaixa> findByCaixaIdOrderByRegistradaEmAsc(UUID caixaId);
}
