export interface EstadisticasPersonalDTIFiltro {
  fechaDesde: string;
  fechaHasta: string;
  idPersonal: number | null;
}

export interface EstadisticaPersonalIdentidad {
  idPersonal: number;
  apellidoPersonal: string;
  nombrePersonal: string;
  jerarquiaPersonal: string | null;
  plazaPersonal: string | null;
  activo: boolean;
}

export interface EstadisticaPersonalTotales {
  totalServicios: number;
  diasConServicios: number;
  habituales: number;
  turnos: number;
  especiales: number;
  otros: number;
  manana: number;
  tarde: number;
  sinFranja: number;
  reemplazos: number;
  nocturnosDiaSiguiente: number;
  minutosProgramados: number;
  sinDuracion: number;
}

export interface EstadisticaPersonalMes extends EstadisticaPersonalTotales {
  idPersonal: number;
  anio: number;
  mes: number;
}

export interface EstadisticaPersonalFila
  extends EstadisticaPersonalIdentidad, EstadisticaPersonalTotales {
  meses: EstadisticaPersonalMes[];
}

export interface EstadisticasPersonalDTIResultado {
  fechaDesde: string;
  fechaHasta: string;
  idPersonal: number | null;
  personas: EstadisticaPersonalIdentidad[];
  filas: EstadisticaPersonalFila[];
}
