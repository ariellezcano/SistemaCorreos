export class RotacionTurno {
  idRotacionTurno: number = 0;
  grupoTurno: number = 0;

  fechaDesde: string = '';
  fechaHasta: string = '';

  tipoRotacion: string = '';

  observaciones: string | null = null;

  fechaCreacion: string | null = null;

  activo: boolean = true;

  // Datos relacionados
  nombreGrupo: string | null = null;
  ordenGrupo: number = 0;
}