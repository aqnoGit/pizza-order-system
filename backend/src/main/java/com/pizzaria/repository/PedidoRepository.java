package com.pizzaria.repository;

import com.pizzaria.entity.Pedido;
import com.pizzaria.entity.StatusPedido;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PedidoRepository extends JpaRepository<Pedido, UUID> {

    @EntityGraph(attributePaths = "itens")
    List<Pedido> findByStatusInOrderByRegistradoEmAsc(Collection<StatusPedido> status);

    @EntityGraph(attributePaths = "itens")
    List<Pedido> findByPagamentoConfirmadoEmIsNotNullAndConfirmacaoEnviadaEmIsNullAndStatusNotOrderByRegistradoEmAsc(
            StatusPedido status);

    @EntityGraph(attributePaths = "itens")
    List<Pedido> findByComandaId(UUID comandaId);

    List<Pedido> findByComandaIdInAndStatus(Collection<UUID> comandaIds, StatusPedido status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Pedido p where p.id = :id")
    Optional<Pedido> buscarParaAlterar(@Param("id") UUID id);
}
