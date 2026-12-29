export type EstadoDisponibilidad = 'DISPONIBLE' | 'LICENCIA' | 'REVISAR';

export interface DisponibilidadPersonalDTIFiltro {
  fecha: string;
  horizonte: number;
}

export interface DisponibilidadLicenciaDTI {
  idPersonal: number;
  idDetLicencia: number;
  tipoLicencia: string | null;
  desde: string | null;
  hasta: string | null;
}

export interface DisponibilidadServicioDTI {
  idPersonal: number;
  idDetalleServicio: number;
  fecha: string;
  tipoServicio: string | null;
  turno: string | null;
  horaDesde: string | null;
  horaHasta: string | null;
  finalizaDiaSiguiente: boolean;
}

export interface DisponibilidadPersonaDTI {
  idPersonal: number;
  apellidoPersonal: string;
  nombrePersonal: string;
  jerarquiaPersonal: string | null;
  plazaPersonal: string | null;
  activo: boolean;
  fechaAltaUnidad: string | null;
  fechaBaja: string | null;
  estado: EstadoDisponibilidad;
  advertencia: string | null;
  gruposActuales: string[];
  licencias: DisponibilidadLicenciaDTI[];
  servicios: DisponibilidadServicioDTI[];
  reincorporacionPrevista: string | null;
}

export interface DisponibilidadEventoDTI {
  idPersonal: number;
  nombrePersonal: string;
  fecha: string;
  tipo: 'INICIO' | 'REINCORPORACION';
}

export interface DisponibilidadDiaDTI {
  fecha: string;
  inicios: number;
  reincorporaciones: number;
}

export interface DisponibilidadPersonalDTIResultado {
  fecha: string;
  fechaHasta: string;
  tienePlanillaOficial: boolean;
  filas: DisponibilidadPersonaDTI[];
  eventos: DisponibilidadEventoDTI[];
  dias: DisponibilidadDiaDTI[];
}
