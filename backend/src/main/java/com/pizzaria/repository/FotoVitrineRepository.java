package com.pizzaria.repository;

import com.pizzaria.entity.FotoVitrine;
import com.pizzaria.entity.LocalFoto;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface FotoVitrineRepository extends JpaRepository<FotoVitrine, UUID> {

    /** Só os dados da lista, sem carregar as imagens. */
    @Query("select new com.pizzaria.repository.FotoVitrineRepository$ResumoFoto(f.id, f.local, f.ordem, f.logoLargura, f.logoTopo)"
            + " from FotoVitrine f order by f.local, f.ordem")
    List<ResumoFoto> listarResumos();

    List<FotoVitrine> findByLocalOrderByOrdemAsc(LocalFoto local);

    record ResumoFoto(UUID id, LocalFoto local, Integer ordem, Integer logoLargura, Integer logoTopo) {
    }
}
