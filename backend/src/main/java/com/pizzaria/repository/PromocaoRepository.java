package com.pizzaria.repository;

import com.pizzaria.entity.Promocao;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PromocaoRepository extends JpaRepository<Promocao, UUID> {

    List<Promocao> findAllByOrderByCriadaEmDesc();

    List<Promocao> findByAtivaTrueOrderByCriadaEmDesc();
}
