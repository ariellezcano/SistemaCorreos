import { RotacionTurno } from './rotacionTurno';

export class ReprogramarRotacionTurno {
  idRotacionOrigen = 0;

  agregarBloque = false;

  fechaDesde = '';

  fechaHasta = '';

  motivo = '';

  tokenPrevisualizacion: string | null = null;
}

export interface CambioReprogramacionTurno {
  anterior: RotacionTurno;

  nueva: RotacionTurno;
}

export interface ResultadoReprogramacionTurno {
  agregarBloque: boolean;

  origen: RotacionTurno;

  nueva: RotacionTurno;

  cambiosPosteriores: CambioReprogramacionTurno[];

  nombreGrupoSiguiente: string | null;

  tokenPrevisualizacion: string | null;
}