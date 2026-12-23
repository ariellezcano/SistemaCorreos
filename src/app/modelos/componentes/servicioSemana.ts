export interface ServicioSemana {
  fechaDesde: string;
  fechaHasta: string;

  dias: DiaSemanaServicio[];

  personal: PersonalSemanaServicio[];

  licencias: LicenciaSemanaServicio[];

  horarios: HorarioSemanaServicio[];

  advertencias: string[];
}

export interface DiaSemanaServicio {
  fecha: string;

  nombreDia: string;

  tipoDia: string;

  esFinDeSemana: boolean;

  esFeriado: boolean;

  generaTurno: boolean;

  calendarioInhabil: number | null;

  rotacionTurno: number | null;

  grupoTurno: number | null;

  nombreGrupo: string | null;

  descripcion: string | null;

  integrantesGrupo: number[];

  personalDisponible: number[];

  personalConLicencia: number[];

  advertencias: string[];

  turnoAnulado?: boolean;

  motivoAnulacion?: string | null;
}

export interface PersonalSemanaServicio {
  idPersonal: number;

  nombre: string;

  apellido: string;

  jerarquia: string;

  plaza: string;
}

export interface LicenciaSemanaServicio {
  idLicencia: number;

  idDetLicencia: number;

  personal: number;

  fechaNotificacion: string | null;

  fechaFinalizacion: string | null;
}

export interface HorarioSemanaServicio {
  idConfigHorarioServicio: number;

  tipoDia: string;

  turno: string;

  horaDesde: string | null;
  horaHasta: string | null;
}

export interface AsignacionServicio {
  personal: number;

  nombrePersonal: string;

  apellidoPersonal: string;

  jerarquiaPersonal: string;

  plazaPersonal: string;

  tipoServicio: 'HABITUAL' | 'TURNO' | 'ESPECIAL';

  turno: 'MANANA' | 'TARDE' | null;

  horaDesde: string | null;

  horaHasta: string | null;

  descripcion: string | null;

  esReemplazo: boolean;

  personalReemplazado: number | null;

  finalizaDiaSiguiente?: boolean;

  observaciones: string | null;
}

export interface DiaServicioEdicion extends DiaSemanaServicio {
  tipoDiaOriginal: string;

  asignaciones: AsignacionServicio[];
}
