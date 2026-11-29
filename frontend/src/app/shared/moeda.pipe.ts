import { Pipe, PipeTransform } from '@angular/core';

const formatadorMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

@Pipe({ name: 'moeda' })
export class MoedaPipe implements PipeTransform {
  transform(valor: number): string {
    return formatadorMoeda.format(valor);
  }
}
