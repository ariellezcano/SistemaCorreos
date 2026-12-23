// ======================================================
// ESTADOS Y TIPOS DE LA PLANILLA
// ======================================================

export type EstadoPlanillaServicio =
  | 'BORRADOR'
  | 'CONFIRMADA'
  | 'RECTIFICADA'
  | 'ANULADA';

export type ModalidadPlanilla = 'LABORABLE' | 'TURNO' | 'INHABIL';

export type TipoServicioPlanilla = 'HABITUAL' | 'TURNO' | 'ESPECIAL';

export type TurnoPlanilla = 'MANANA' | 'TARDE';

// ======================================================
// CABECERA DE PLANILLA GUARDADA
// ======================================================

export interface PlanillaServicio {
  idPlanillaServicio: number;

  fechaDesde: string;
  fechaHasta: string;

  version: number;
  planillaAnterior: number | null;

  estado: EstadoPlanillaServicio;
  vigente: boolean;

  motivoRectificacion: string | null;
  observaciones: string | null;

  fechaCreacion: string;
  fechaModificacion: string | null;
  fechaConfirmacion: string | null;

  usuarioCrea: number;
  usuarioModifica: number | null;
  usuarioConfirma: number | null;

  activo: boolean;

  // ROWVERSION recibido de la API como una cadena Base64.
  // No convertirlo a número ni modificar su contenido.
  controlVersion: string;
}

// ======================================================
// DETALLE DEL SERVICIO GUARDADO
// ======================================================

export interface DetalleServicio {
  idDetalleServicio: number;
  diaServicio: number;

  personal: number;

  tipoServicio: TipoServicioPlanilla;
  turno: TurnoPlanilla | null;

  // La API serializa TimeSpan como HH:mm:ss.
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

// ======================================================
// DIA DE LA PLANILLA GUARDADA
// ======================================================

export interface DiaServicio {
  idDiaServicio: number;
  planillaServicio: number;

  fecha: string;
  tipoDia: ModalidadPlanilla;

  modalidadManana: ModalidadPlanilla;
  modalidadTarde: ModalidadPlanilla;

  calendarioInhabil: number | null;
  rotacionTurno: number | null;
  grupoTurno: number | null;

  nombreGrupo: string | null;
  descripcion: string | null;

  turnoAnulado: boolean;
  motivoAnulacion: string | null;

  activo: boolean;

  asignaciones: DetalleServicio[];
}

// ======================================================
// RESPUESTA COMPLETA DE LA API
// ======================================================

export interface PlanillaServicioDetalle {
  planilla: PlanillaServicio;
  dias: DiaServicio[];
  advertencias: string[];
}

// ======================================================
// ASIGNACION A ENVIAR A LA API
// ======================================================

export interface GuardarDetalleServicio {
  personal: number;

  tipoServicio: TipoServicioPlanilla;
  turno: TurnoPlanilla | null;

  // HH:mm o HH:mm:ss. Null si todavía no se conoce.
  horaDesde: string | null;
  horaHasta: string | null;

  finalizaDiaSiguiente: boolean;

  descripcion: string | null;

  personalReemplazado: number | null;
  observaciones: string | null;
}

// ======================================================
// DIA A GUARDAR
// ======================================================

export interface GuardarDiaServicio {
  fecha: string;

  modalidadManana: ModalidadPlanilla;
  modalidadTarde: ModalidadPlanilla;

  // Contexto de rotación y calendario visto por el usuario.
  calendarioInhabil: number | null;
  rotacionTurno: number | null;
  grupoTurno: number | null;
  turnoAnulado: boolean;

  // Enviar [] para guardar un día sin asignaciones.
  asignaciones: GuardarDetalleServicio[];
}

// ======================================================
// SOLICITUD PARA GUARDAR EL BORRADOR COMPLETO
// ======================================================

export interface GuardarBorradorServicio {
  // Null al crear; ID existente al modificar.
  idPlanillaServicio: number | null;

  // Null al crear; Base64 recibido de la API al modificar.
  controlVersion: string | null;

  // Lunes, formato YYYY-MM-DD.
  fechaDesde: string;

  observaciones: string | null;

  // Debe contener los siete días completos.
  dias: GuardarDiaServicio[];
}

// ======================================================
// CONFIRMACION DE PLANILLA SEMANAL
// ======================================================

export interface PrevisualizarConfirmacionServicio {
  idPlanillaServicio: number;
  controlVersion: string;
}

export interface ConfirmarPlanillaServicio
  extends PrevisualizarConfirmacionServicio {
  tokenPrevisualizacion: string;
  aceptaAdvertencias: boolean;
}

export interface ResultadoConfirmacionServicio {
  idPlanillaServicio: number;
  controlVersion: string;
  fechaDesde: string;
  fechaHasta: string;
  version: number;
  totalAsignaciones: number;
  advertencias: string[];
  tokenPrevisualizacion: string;
}

// ======================================================
// RECTIFICACION DE PLANILLA CONFIRMADA
// ======================================================

// ID y ROWVERSION de la versión oficial vigente.
export interface IniciarRectificacionServicio
  extends PrevisualizarConfirmacionServicio {
  motivoRectificacion: string;
}

// ID y ROWVERSION del borrador de rectificación.
// Conserva el contrato de los siete días.
export interface GuardarRectificacionServicio extends GuardarBorradorServicio {
  idPlanillaServicio: number;
  controlVersion: string;
  motivoRectificacion: string;
}

// ======================================================
// COPIAR SERVICIOS HABITUALES DE LA SEMANA ANTERIOR
// ======================================================

export type CopiarSemanaServicio = GuardarBorradorServicio;

export interface AsignacionCopiaSemanaServicio {
  fechaOrigen: string;
  fechaDestino: string;
  detalle: DetalleServicio;
}

export interface OmisionCopiaSemanaServicio {
  fechaOrigen: string;
  fechaDestino: string;
  personal: number;
  apellidoPersonal: string;
  nombrePersonal: string;
  tipoServicio: TipoServicioPlanilla;
  turno: TurnoPlanilla | null;
  codigo: string;
  motivo: string;
}

export interface ResultadoCopiaSemanaServicio {
  origen: PlanillaServicio;
  fechaDesde: string;
  fechaHasta: string;
  idPlanillaServicio: number | null;
  controlVersion: string | null;
  totalOrigen: number;
  totalExistentes: number;
  totalCopiables: number;
  totalOmitidas: number;
  copiables: AsignacionCopiaSemanaServicio[];
  omitidas: OmisionCopiaSemanaServicio[];
  advertencias: string[];
}
