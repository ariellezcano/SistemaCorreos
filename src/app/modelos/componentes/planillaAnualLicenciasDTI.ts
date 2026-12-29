export interface PlanillaAnualDia {
  fecha: string;
  mes: number;
  dia: number;
  semana: string;
  inhabil: boolean;
  finSemana: boolean;
  feriado: string;
  grupo: number | null;
  turno: string;
  observacion: string;
}
export interface PlanillaAnualSaldo {
  idLicencia: number;
  anio: number;
  tipo: string;
  totalDias: number;
  diasDisponibles: number;
  diasViajeDisponibles: number;
}
export interface PlanillaAnualCelda {
  tipo: string;
  texto: string;
  detalle: string;
}
export interface PlanillaAnualPersona {
  idPersonal: number;
  nombre: string;
  apellido: string;
  jerarquia: string | null;
  plaza: string | null;
  seccion: string;
  anio: number | null;
  dias: number | null;
  prox: number | null;
  viajeDisponible: number | null;
  saldos: PlanillaAnualSaldo[];
  celdas: Record<string, PlanillaAnualCelda>;
  advertencias: string[];
}
export interface PlanillaAnualGrupo {
  idGrupoTurno: number;
  orden: number;
  nombre: string;
  integrantes: string[];
}
export interface PlanillaAnualLicenciasDTI {
  anio: number;
  dias: PlanillaAnualDia[];
  personas: PlanillaAnualPersona[];
  grupos: PlanillaAnualGrupo[];
  advertencias: string[];
}
