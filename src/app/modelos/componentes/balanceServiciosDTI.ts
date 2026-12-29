import { EstadisticaPersonalTotales } from './estadisticasPersonalDTI';

export interface BalanceServiciosDTIFiltro {
  fechaDesde: string;
  fechaHasta: string;
}

export type MetricaBalance = 'totalServicios' | 'habituales' | 'turnos'
  | 'especiales' | 'reemplazos' | 'minutosProgramados';

export type ModoBalance = 'TOTAL' | 'AJUSTADO';

export interface BalanceServicioFila extends EstadisticaPersonalTotales {
  idPersonal: number;
  apellidoPersonal: string;
  nombrePersonal: string;
  jerarquiaPersonal: string | null;
  plazaPersonal: string | null;
  activo: boolean;
  fechaAltaUnidad: string | null;
  fechaBaja: string | null;
  diasUnidad: number | null;
  diasConLicencia: number | null;
  diasDisponibles: number | null;
  asignacionesFueraDisponibilidad: number;
  licenciasIncompletas: number;
  comparable: boolean;
  motivoNoComparable: string | null;
}

export interface BalanceServiciosDTIResultado {
  fechaDesde: string;
  fechaHasta: string;
  diasPeriodo: number;
  diasConPlanilla: number;
  filas: BalanceServicioFila[];
}
