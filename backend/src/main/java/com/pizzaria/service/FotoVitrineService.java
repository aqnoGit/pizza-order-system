package com.pizzaria.service;

import com.pizzaria.dto.request.FotoVitrineRequest;
import com.pizzaria.dto.request.LogoAberturaRequest;
import com.pizzaria.dto.response.FotoVitrineResponse;
import com.pizzaria.entity.FotoVitrine;
import com.pizzaria.entity.LocalFoto;
import com.pizzaria.exception.FotoInvalidaException;
import com.pizzaria.exception.RecursoNaoEncontradoException;
import com.pizzaria.repository.FotoVitrineRepository;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class FotoVitrineService {

    public static final int MAXIMO_CARROSSEL = 10;
    public static final int MAXIMO_BYTES = 2 * 1024 * 1024;
    public static final String MENSAGEM_FOTO_NAO_ENCONTRADA = "Foto nao encontrada";
    public static final String MENSAGEM_FORMATO = "Envie uma imagem JPG, PNG ou WebP.";
    public static final String MENSAGEM_TAMANHO = "A foto passou de 2 MB.";
    public static final String MENSAGEM_LIMITE = "O carrossel aceita no máximo " + MAXIMO_CARROSSEL + " fotos.";

    private final FotoVitrineRepository repositorio;

    @Transactional(readOnly = true)
    public List<FotoVitrineResponse> listar() {
        return repositorio.listarResumos().stream()
                .map(resumo -> new FotoVitrineResponse(resumo.id(), resumo.local(), resumo.ordem(), resumo.logoLargura(),
                        resumo.logoTopo()))
                .toList();
    }

    @Transactional(readOnly = true)
    public FotoVitrine buscar(UUID id) {
        FotoVitrine foto = repositorio.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_FOTO_NAO_ENCONTRADA));
        if (foto.getConteudo() == null) { // carrega a imagem dentro da transação
            throw new RecursoNaoEncontradoException(MENSAGEM_FOTO_NAO_ENCONTRADA);
        }
        return foto;
    }

    @Transactional
    public FotoVitrineResponse adicionar(FotoVitrineRequest requisicao) {
        byte[] conteudo = decodificar(requisicao.imagem());
        String tipo = tipoDaImagem(conteudo);
        List<FotoVitrine> existentes = repositorio.findByLocalOrderByOrdemAsc(requisicao.local());
        if (requisicao.local() == LocalFoto.ABERTURA) {
            // A abertura tem uma foto só: a nova substitui a anterior.
            repositorio.deleteAll(existentes);
            repositorio.flush();
            existentes = List.of();
        } else if (existentes.size() >= MAXIMO_CARROSSEL) {
            throw new FotoInvalidaException(MENSAGEM_LIMITE);
        }
        int ordem = existentes.stream().mapToInt(FotoVitrine::getOrdem).max().orElse(-1) + 1;
        FotoVitrine nova = new FotoVitrine(requisicao.local(), ordem, tipo, conteudo);
        if (requisicao.local() == LocalFoto.ABERTURA) {
            nova.ajustarLogo(requisicao.logoLargura(), requisicao.logoTopo());
        }
        return paraResposta(repositorio.save(nova));
    }

    @Transactional
    public FotoVitrineResponse ajustarLogo(UUID id, LogoAberturaRequest requisicao) {
        FotoVitrine foto = repositorio.findById(id)
                .filter(encontrada -> encontrada.getLocal() == LocalFoto.ABERTURA)
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_FOTO_NAO_ENCONTRADA));
        foto.ajustarLogo(requisicao.logoLargura(), requisicao.logoTopo());
        return paraResposta(foto);
    }

    private static FotoVitrineResponse paraResposta(FotoVitrine foto) {
        return new FotoVitrineResponse(foto.getId(), foto.getLocal(), foto.getOrdem(), foto.getLogoLargura(),
                foto.getLogoTopo());
    }

    @Transactional
    public void remover(UUID id) {
        if (!repositorio.existsById(id)) {
            throw new RecursoNaoEncontradoException(MENSAGEM_FOTO_NAO_ENCONTRADA);
        }
        repositorio.deleteById(id);
    }

    /** Reordena o carrossel na ordem dos ids recebidos; ids de fora ficam no fim. */
    @Transactional
    public void ordenarCarrossel(List<UUID> ids) {
        List<FotoVitrine> fotos = repositorio.findByLocalOrderByOrdemAsc(LocalFoto.CARROSSEL);
        Map<UUID, FotoVitrine> porId = fotos.stream().collect(Collectors.toMap(FotoVitrine::getId, Function.identity()));
        int ordem = 0;
        for (UUID id : ids) {
            FotoVitrine foto = porId.remove(id);
            if (foto != null) {
                foto.mudarOrdem(ordem++);
            }
        }
        for (FotoVitrine foto : fotos) {
            if (porId.containsKey(foto.getId())) {
                foto.mudarOrdem(ordem++);
            }
        }
    }

    static byte[] decodificar(String imagem) {
        String base64 = imagem.contains(",") ? imagem.substring(imagem.indexOf(',') + 1) : imagem;
        if (base64.length() > MAXIMO_BYTES / 3 * 4 + 8) {
            throw new FotoInvalidaException(MENSAGEM_TAMANHO);
        }
        try {
            return Base64.getMimeDecoder().decode(base64);
        } catch (IllegalArgumentException erro) {
            throw new FotoInvalidaException(MENSAGEM_FORMATO);
        }
    }

    /** Confere pelos primeiros bytes que é mesmo uma imagem. */
    static String tipoDaImagem(byte[] conteudo) {
        if (conteudo.length > 12 && conteudo[0] == 'R' && conteudo[1] == 'I' && conteudo[2] == 'F' && conteudo[3] == 'F'
                && conteudo[8] == 'W' && conteudo[9] == 'E' && conteudo[10] == 'B' && conteudo[11] == 'P') {
            return "image/webp";
        }
        if (conteudo.length > 3 && (conteudo[0] & 0xFF) == 0xFF && (conteudo[1] & 0xFF) == 0xD8) {
            return "image/jpeg";
        }
        if (conteudo.length > 8 && (conteudo[0] & 0xFF) == 0x89 && conteudo[1] == 'P' && conteudo[2] == 'N'
                && conteudo[3] == 'G') {
            return "image/png";
        }
        throw new FotoInvalidaException(MENSAGEM_FORMATO);
    }
}
