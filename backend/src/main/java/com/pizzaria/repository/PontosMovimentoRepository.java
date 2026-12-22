package com.pizzaria.repository;

import com.pizzaria.entity.PontosMovimento;
import com.pizzaria.entity.TipoMovimentoPontos;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PontosMovimentoRepository extends JpaRepository<PontosMovimento, UUID> {

    List<PontosMovimento> findByClienteIdOrderByCriadoEmAsc(UUID clienteId);

    Optional<PontosMovimento> findByPedidoIdAndTipo(UUID pedidoId, TipoMovimentoPontos tipo);

    boolean existsByPedidoIdAndTipo(UUID pedidoId, TipoMovimentoPontos tipo);
}
