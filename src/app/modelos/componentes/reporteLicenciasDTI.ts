export type FiltroSaldoLicencias =
  | ''
  | 'CON_SALDO'
  | 'SIN_SALDO'
  | 'VIAJE_DISPONIBLE';

export interface ReporteLicenciasDTIFiltro {
  anio: number | null;
  idPersonal: number | null;
  tipoLicencia: string;
  estado: string;
  saldo: FiltroSaldoLicencias;
  paginaActual: number;
  tamanoPagina: number;
}

export interface ReporteLicenciasPersonal {
  idPersonal: number;
  nombrePersonal: string;
  apellidoPersonal: string;
  jerarquia: string | null;
  plaza: string | null;
}

export interface ReporteLicenciaDTIPeriodo {
  idDetLicencia: number;
  licencia: number;
  fechaNotificacion: string | null;
  fechaFinalizacion: string | null;
  diasSacados: number;
  diasViaje: number;
  estado: string;
}

export interface ReporteLicenciaDTIFila extends ReporteLicenciasPersonal {
  idLicencia: number;
  nroExpte: string | null;
  anio: number;
  tipoLicencia: string;
  descripcionTipoLicencia: string | null;
  descripcionMotivoLicencia: string | null;
  unidadTiempo: string | null;
  tipoComputo: string | null;
  estado: string;
  totalDias: number;
  diasUtilizados: number;
  diasDisponibles: number;
  avisoViaje: boolean;
  diasViajeUtilizados: number;
  diasViajeDisponibles: number;
  cantidadPeriodos: number;
  periodos: ReporteLicenciaDTIPeriodo[];
}

export interface ReporteLicenciasDTIResultado {
  anio: number;
  fechaConsulta: string;
  paginaActual: number;
  tamanoPagina: number;
  totalPaginas: number;
  totalRegistros: number;
  totalPersonas: number;
  conSaldo: number;
  sinSaldo: number;
  conViajeDisponible: number;
  personas: ReporteLicenciasPersonal[];
  tipos: string[];
  estados: string[];
  filas: ReporteLicenciaDTIFila[];
}
