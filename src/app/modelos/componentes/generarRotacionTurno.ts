export class GenerarRotacionTurno {
  fechaDesde: string = '';

  fechaHasta: string = '';

  grupoInicial: number | null = null;

  agruparFeriados: boolean = true;

  separarFeriados: string[] = [];

  tokenPrevisualizacion: string | null = null;
}