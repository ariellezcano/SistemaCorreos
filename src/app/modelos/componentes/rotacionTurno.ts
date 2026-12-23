export class RotacionTurno {
  idRotacionTurno: number = 0;
  grupoTurno: number = 0;

  fechaDesde: string = '';
  fechaHasta: string = '';
  tipoRotacion: string = '';
  observaciones?: string | null = null;

  fechaCreacion: string = '';
  activo: boolean = true;

  // =====================================================
  // ADMINISTRACION DE ROTACIONES
  // =====================================================

  anulada?: boolean = false;

  consumeRotacion?: boolean = true;

  motivoAnulacion?: string | null = null;

  fechaAnulacion?: string | null = null;

  usuarioAnulacion?: number | null = null;

  // =====================================================
  // ADELANTAMIENTO
  // =====================================================

  rotacionOrigen?: number | null = null;

  rotacionAdelantada?: number | null = null;

  fechaDesdeAdelantada?: string | null = null;

  fechaHastaAdelantada?: string | null = null;

  // =====================================================
  // DATOS COMPLEMENTARIOS
  // =====================================================

  nombreGrupo: string = '';

  ordenGrupo: number = 0;

  nombreUsuarioAnulacion?: string | null = null;
}
