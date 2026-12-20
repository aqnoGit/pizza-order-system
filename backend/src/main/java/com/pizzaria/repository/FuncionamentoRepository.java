package com.pizzaria.repository;

import com.pizzaria.entity.Funcionamento;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FuncionamentoRepository extends JpaRepository<Funcionamento, Integer> {
}
