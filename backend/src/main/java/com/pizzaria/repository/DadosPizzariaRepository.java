package com.pizzaria.repository;

import com.pizzaria.entity.DadosPizzaria;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DadosPizzariaRepository extends JpaRepository<DadosPizzaria, Integer> {
}
