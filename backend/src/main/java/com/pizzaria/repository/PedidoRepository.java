package com.pizzaria.repository;

import com.pizzaria.entity.Pedido;
import com.pizzaria.entity.StatusPedido;
import jakarta.persistence.LockModeType;
import java.time.LocalDateTime;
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

    /** Pedidos de delivery do cliente entregues desde a data (sem contar um pedido, o que está sendo creditado). */
    @Query("select count(p) from Pedido p where p.status = com.pizzaria.entity.StatusPedido.ENTREGUE "
            + "and p.entregueEm >= :desde and p.id <> :exceto "
            + "and p.comandaId in (select c.id from Comanda c where c.clienteId = :clienteId)")
    long contarEntreguesDoCliente(@Param("clienteId") UUID clienteId, @Param("desde") LocalDateTime desde,
            @Param("exceto") UUID exceto);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Pedido p where p.id = :id")
    Optional<Pedido> buscarParaAlterar(@Param("id") UUID id);
}
