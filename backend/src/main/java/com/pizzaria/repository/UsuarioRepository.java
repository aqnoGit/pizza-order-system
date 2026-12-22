package com.pizzaria.repository;

import com.pizzaria.entity.Perfil;
import com.pizzaria.entity.Usuario;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UsuarioRepository extends JpaRepository<Usuario, UUID> {

    Optional<Usuario> findByNomeAndPerfilIn(String nome, Collection<Perfil> perfis);

    Optional<Usuario> findByTelefoneAndPerfilIn(String telefone, Collection<Perfil> perfis);

    boolean existsByNomeAndPerfil(String nome, Perfil perfil);

    boolean existsByNome(String nome);

    boolean existsByNomeAndIdNot(String nome, UUID id);

    List<Usuario> findByPerfilIn(Collection<Perfil> perfis);

    List<Usuario> findByPerfilInAndExcluidoEmIsNull(Collection<Perfil> perfis);

    /** Trava o cliente até o fim da transação: dois pedidos ao mesmo tempo não gastam os mesmos pontos. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from Usuario u where u.id = :id")
    Optional<Usuario> travarPorId(@Param("id") UUID id);
}
