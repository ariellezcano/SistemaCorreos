// Modelos de solo lectura para Reportes de personal.

export type TipoConsultaServicio = '' | 'HABITUAL' | 'TURNO' | 'ESPECIAL';
export type FranjaConsultaServicio = '' | 'MANANA' | 'TARDE' | 'SIN_FRANJA';

export interface ConsultaServiciosDTIFiltro {
  fechaDesde: string;
  fechaHasta: string;
  idPersonal: number | null;
  tipoServicio: TipoConsultaServicio;
  turno: FranjaConsultaServicio;
  paginaActual: number;
  tamanoPagina: number;
}

export interface ConsultaPersonalDTI {
  idPersonal: number;
  apellidoPersonal: string;
  nombrePersonal: string;
  jerarquiaPersonal: string;
  plazaPersonal: string | null;
}

export interface ConsultaServicioDTIFila {
  idPlanillaServicio: number;
  version: number;
  fecha: string;
  idDetalleServicio: number;
  diaServicio: number;
  personal: number;
  tipoServicio: 'HABITUAL' | 'TURNO' | 'ESPECIAL';
  turno: 'MANANA' | 'TARDE' | null;
  horaDesde: string | null;
  horaHasta: string | null;
  finalizaDiaSiguiente: boolean;
  descripcion: string | null;
  apellidoPersonal: string;
  nombrePersonal: string;
  jerarquiaPersonal: string;
  plazaPersonal: string | null;
  esReemplazo: boolean;
  personalReemplazado: number | null;
  observaciones: string | null;
  activo: boolean;
}

export interface ConsultaServiciosDTIResultado {
  fechaDesde: string;
  fechaHasta: string;
  idPersonal: number | null;
  tipoServicio: string | null;
  turno: string | null;
  paginaActual: number;
  tamanoPagina: number;
  totalPaginas: number;
  totalRegistros: number;
  totalPersonas: number;
  totalDiasConServicios: number;
  totalHabituales: number;
  totalTurnos: number;
  totalEspeciales: number;
  totalReemplazos: number;
  personas: ConsultaPersonalDTI[];
  filas: ConsultaServicioDTIFila[];
}
