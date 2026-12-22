import { RotacionTurno } from './rotacionTurno';

export class ResultadoRotacionTurno {
  fechaDesde: string = '';

  fechaHasta: string = '';

  totalBloques: number = 0;

  totalDiasTurno: number = 0;

  proximoGrupo: number = 0;

  nombreProximoGrupo: string | null = null;

  tokenPrevisualizacion: string | null = null;

  rotaciones: RotacionTurno[] = [];
}