import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API } from '../config/caminhos';
import { PIZZARIA } from '../config/pizzaria';
import { formatarTelefone } from '../../shared/util/texto';

export interface DadosPizzaria {
  nome: string;
  rua: string;
  numero: string;
  bairro: string;
  cidade: string;
  estado: string;
  /** Os campos do endereço juntos numa linha, montada pelo servidor (só leitura). */
  endereco: string;
  /** Só dígitos, com DDI e DDD (ex.: 5574999271239). */
  whatsapp: string;
  taxaEntrega: number;
}

/**
 * Nome, endereço, WhatsApp e taxa de entrega, editados em Configurações.
 * Começa com os valores de PIZZARIA e troca pelos do servidor ao carregar.
 */
@Injectable({ providedIn: 'root' })
export class DadosPizzariaService {
  private readonly http = inject(HttpClient);

  readonly dados = signal<DadosPizzaria>({ ...PIZZARIA });
  /** "(74) 99927-1239" */
  readonly telefone = computed(() => formatarTelefone(this.dados().whatsapp.replace(/^55/, '')));

  carregar(): void {
    this.http.get<DadosPizzaria>(API.pizzaria).subscribe({
      next: (dados) => this.aplicar(dados),
      error: () => undefined,
    });
  }

  alterar(dados: DadosPizzaria): Observable<DadosPizzaria> {
    const { rua, numero, bairro, cidade, estado, whatsapp, taxaEntrega } = dados;
    return this.http
      .put<DadosPizzaria>(API.pizzaria, { rua, numero, bairro, cidade, estado, whatsapp, taxaEntrega }).pipe(tap((salvos) => this.aplicar(salvos)));
  }

  private aplicar(dados: DadosPizzaria): void {
    const normalizados = { ...dados, taxaEntrega: Number(dados.taxaEntrega) };
    this.dados.set(normalizados);
    // As mensagens de WhatsApp (funções soltas) leem PIZZARIA na hora de montar o texto.
    Object.assign(PIZZARIA, normalizados);
  }
}
