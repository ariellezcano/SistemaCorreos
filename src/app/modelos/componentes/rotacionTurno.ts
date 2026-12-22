export class RotacionTurno {

  idRotacionTurno: number = 0;
  grupoTurno: number = 0;

  fechaDesde: string = '';
  fechaHasta: string = '';

  tipoRotacion: string = '';
  observaciones?: string | null = null;

  fechaCreacion: string = '';
  activo: boolean = true;

  // ============================================
  // ADMINISTRACIÓN DE ROTACIONES
  // ============================================

  anulada?: boolean = false;

  consumeRotacion?: boolean = true;

  motivoAnulacion?: string | null = null;

  fechaAnulacion?: string | null = null;

  usuarioAnulacion?: number | null = null;

  // ============================================
  // DATOS COMPLEMENTARIOS
  // ============================================

  nombreGrupo: string = '';

  ordenGrupo: number = 0;

  nombreUsuarioAnulacion?: string | null = null;
}