import { Component, HostListener, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import Swal from 'sweetalert2';
import { Utils } from 'src/app/utils/utils';

import { ServicioDTIService } from 'src/app/services/componentes/servicio-dti.service';
import {
  ServicioSemana,
  DiaServicioEdicion,
  PersonalSemanaServicio,
  AsignacionServicio,
  HorarioSemanaServicio,
} from 'src/app/modelos/componentes/servicioSemana';

import {
  PlanillaServicio,
  PlanillaServicioDetalle,
  DiaServicio,
  DetalleServicio,
  GuardarBorradorServicio,
  GuardarDiaServicio,
  GuardarDetalleServicio,
  PrevisualizarConfirmacionServicio,
  ConfirmarPlanillaServicio,
  ResultadoConfirmacionServicio,
  IniciarRectificacionServicio,
  GuardarRectificacionServicio,
  CopiarSemanaServicio,
  ResultadoCopiaSemanaServicio,
} from 'src/app/modelos/componentes/planillaServicio';

// ======================================================
// ORDEN INSTITUCIONAL DEL PERSONAL (SOLO PRESENTACION)
// ======================================================
// Escala de mayor a menor. Los alias no alteran los datos guardados.
// Las jerarquías no reconocidas conservan un orden alfabético antes
// del personal contratado hasta que se revise su denominación.
const PRIORIDAD_JERARQUIA_SERVICIOS: Readonly<Record<string, number>> = {
  'COMISARIO GENERAL': 10,
  'COMISARIO MAYOR': 20,
  'COMISARIO INSPECTOR': 30,
  'COMISARIO PRINCIPAL': 40,
  'COMISARIO': 50,
  'SUBCOMISARIO': 60,
  'OFICIAL PRINCIPAL': 70,
  'OFICIAL AUXILIAR': 80,
  'OFICIAL AYUDANTE': 90,
  'OFICIAL SUBAYUDANTE': 95,
  'OFICIAL SUB AYUDANTE': 95,
  'SUBOFICIAL MAYOR': 100,
  'SUBOFICIAL PRINCIPAL': 110,
  'SARGENTO AYUDANTE': 120,
  'SARGENTO AYTE': 120,
  'SARGENTO PRIMERO': 130,
  'SARGENTO 1': 130,
  'SARGENTO 1RO': 130,
  'SARGENTO 1ER': 130,
  'SARGENTO': 140,
  'CABO PRIMERO': 150,
  'CABO 1': 150,
  'CABO 1RO': 150,
  'CABO 1ER': 150,
  'CABO': 160,
  'AGENTE': 170,
  'PERSONAL DE TROPA': 170,
  'CONTRATADO': 1000,
};

type PersonaOrdenServicio = {
  jerarquia?: unknown;
  plaza?: unknown;
  apellido?: unknown;
  nombre?: unknown;
  id: number;
};

const comparadorNombresServicio = new Intl.Collator('es-AR', {
  sensitivity: 'accent',
});

function prioridadJerarquiaServicio(valor: unknown): number {
  const clave = String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[.°ºª]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return Object.prototype.hasOwnProperty.call(PRIORIDAD_JERARQUIA_SERVICIOS, clave)
    ? PRIORIDAD_JERARQUIA_SERVICIOS[clave] : 900;
}

function plazaParaOrdenServicio(valor: unknown, jerarquia: number): number {
  // Los oficiales/jefes y contratados no se ordenan por plaza.
  const sinPlaza = Number.MAX_SAFE_INTEGER;
  if (jerarquia < 100 || jerarquia > 170) return sinPlaza;

  let cadena = String(valor ?? '').trim().toUpperCase();
  cadena = cadena.replace(/^(?:PLAZA|PZA)\.?\s*/, '');
  cadena = cadena.replace(/^N[.°ºª]*\s*/, '').trim();

  // Admitir plazas numéricas y separador de miles de uso local.
  if (/^[0-9]{1,3}(?:\.[0-9]{3})+$/.test(cadena)) {
    cadena = cadena.replace(/\./g, '');
  }

  if (!/^[0-9]+$/.test(cadena)) return sinPlaza;
  const plaza = Number(cadena);
  return Number.isSafeInteger(plaza) && plaza > 0 && plaza <= 2147483647
    ? plaza : sinPlaza;
}

function compararPersonalServicio(
  a: PersonaOrdenServicio, b: PersonaOrdenServicio,
  integrantesGrupo?: readonly number[]
): number {
  const jerarquiaA = prioridadJerarquiaServicio(a.jerarquia);
  const jerarquiaB = prioridadJerarquiaServicio(b.jerarquia);

  // Contratado siempre al final, aun si integra el grupo del día.
  const contratadoA = jerarquiaA === 1000;
  const contratadoB = jerarquiaB === 1000;
  if (contratadoA !== contratadoB) return contratadoA ? 1 : -1;

  // Exclusivo de la selección del día. No se usa en las planillas ni
  // en la selección múltiple, porque allí pueden intervenir otros grupos.
  if (integrantesGrupo && !contratadoA && !contratadoB) {
    const grupoA = integrantesGrupo.includes(a.id) ? 0 : 1;
    const grupoB = integrantesGrupo.includes(b.id) ? 0 : 1;
    if (grupoA !== grupoB) return grupoA - grupoB;
  }

  return jerarquiaA - jerarquiaB ||
    plazaParaOrdenServicio(a.plaza, jerarquiaA) -
      plazaParaOrdenServicio(b.plaza, jerarquiaB) ||
    comparadorNombresServicio.compare(String(a.apellido ?? '').trim(), String(b.apellido ?? '').trim()) ||
    comparadorNombresServicio.compare(String(a.nombre ?? '').trim(), String(b.nombre ?? '').trim()) ||
    a.id - b.id;
}

function datosPersonalSemanaOrden(p: PersonalSemanaServicio): PersonaOrdenServicio {
  return {
    jerarquia: p.jerarquia,
    plaza: p.plaza,
    apellido: p.apellido,
    nombre: p.nombre,
    id: p.idPersonal,
  };
}

// Se usan los nombres/jerarquía/plaza propios de la asignación.
// Nunca se sustituyen los datos guardados de una versión histórica.
function datosAsignacionOrden(p: AsignacionServicio | DetalleServicio): PersonaOrdenServicio {
  return {
    jerarquia: p.jerarquiaPersonal,
    plaza: p.plazaPersonal,
    apellido: p.apellidoPersonal,
    nombre: p.nombrePersonal,
    id: p.personal,
  };
}

type Turno = 'MANANA' | 'TARDE';
type TurnoEdicion = Turno | 'ESPECIAL';
type ModalidadHorario = 'LABORABLE' | 'TURNO' | 'INHABIL';

type DiaServicioPorHorario = DiaServicioEdicion & {
  modalidadManana: ModalidadHorario;
  modalidadTarde: ModalidadHorario;
  modalidadMananaOriginal: ModalidadHorario;
  modalidadTardeOriginal: ModalidadHorario;
};

interface ResumenMultiple {
  total: number;
  pendientes: { dia: DiaServicioPorHorario; asignacion: AsignacionServicio }[];
  omitidos: { fecha: string; personal: string; motivo: string }[];
  avisos: { fecha: string; personal: string; motivo: string }[];
}

// ======================================================
// ETAPA 19: COMPARACIÓN DE INSTANTÁNEAS (SOLO LECTURA)
// ======================================================

type ValorComparacion = string | number | boolean | null;
interface CampoValorComparacion {
  campo: string;
  valor: ValorComparacion;
}
interface CambioCampoComparacion {
  campo: string;
  anterior: string;
  nuevo: string;
}
interface CambioServicioComparacion {
  tipo: 'AGREGADO' | 'QUITADO' | 'MODIFICADO';
  antes: DetalleServicio | null;
  despues: DetalleServicio | null;
  campos: CambioCampoComparacion[];
}
interface DiaComparacion {
  fecha: string;
  contexto: CambioCampoComparacion[];
  servicios: CambioServicioComparacion[];
  ambiguos: number;
}
interface ResultadoComparacionPlanillas {
  base: PlanillaServicio;
  nueva: PlanillaServicio;
  dias: DiaComparacion[];
  generales: CambioCampoComparacion[];
  agregados: number;
  quitados: number;
  modificados: number;
  diasConContexto: number;
  ambiguos: number;
}

function textoGuardado(valor: string | null | undefined): string | null {
  return valor?.trim() || null;
}

function horaComparacion(valor: string | null | undefined): string | null {
  const texto = textoGuardado(valor);
  if (!texto) return null;
  const partes = /^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?$/.exec(texto);
  if (!partes) return texto;
  const fraccion = (partes[4] || '').replace(/0+$/, '');
  return partes[1].padStart(2, '0') + ':' + partes[2] + ':' +
    (partes[3] || '00') + (fraccion ? '.' + fraccion : '');
}

function valorVisibleComparacion(valor: ValorComparacion): string {
  if (valor === null) return '—';
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
  return String(valor);
}

function camposDistintos(
  a: CampoValorComparacion[], b: CampoValorComparacion[]
): CambioCampoComparacion[] {
  const cambios: CambioCampoComparacion[] = [];
  a.forEach((campo, i) => {
    if (campo.valor !== b[i].valor) cambios.push({
      campo: campo.campo,
      anterior: valorVisibleComparacion(campo.valor),
      nuevo: valorVisibleComparacion(b[i].valor),
    });
  });
  return cambios;
}

function camposServicio(a: DetalleServicio): CampoValorComparacion[] {
  // No comparar idDetalleServicio ni diaServicio: una nueva versión
  // genera otros IDs. El personal sí identifica a la persona asignada.
  return [
    { campo: 'Personal N.º', valor: a.personal },
    { campo: 'Tipo de servicio', valor: a.tipoServicio },
    { campo: 'Turno', valor: a.turno === 'MANANA' ? 'MAÑANA' : (a.turno ?? null) },
    { campo: 'Hora de inicio', valor: horaComparacion(a.horaDesde) },
    { campo: 'Hora de finalización', valor: horaComparacion(a.horaHasta) },
    { campo: 'Finaliza día siguiente', valor: a.finalizaDiaSiguiente === true },
    { campo: 'Descripción', valor: textoGuardado(a.descripcion) },
    { campo: 'Es reemplazo', valor: a.esReemplazo === true },
    { campo: 'Personal reemplazado N.º', valor: a.personalReemplazado ?? null },
    { campo: 'Observaciones', valor: textoGuardado(a.observaciones) },
    { campo: 'Apellido registrado', valor: textoGuardado(a.apellidoPersonal) },
    { campo: 'Nombre registrado', valor: textoGuardado(a.nombrePersonal) },
    { campo: 'Jerarquía registrada', valor: textoGuardado(a.jerarquiaPersonal) },
    { campo: 'Plaza registrada', valor: textoGuardado(a.plazaPersonal) },
  ];
}

function camposDiaComparacion(d: DiaServicio): CampoValorComparacion[] {
  return [
    { campo: 'Tipo de día', valor: d.tipoDia },
    { campo: 'Modalidad mañana', valor: d.modalidadManana },
    { campo: 'Modalidad tarde', valor: d.modalidadTarde },
    { campo: 'Grupo', valor: textoGuardado(d.nombreGrupo) },
    { campo: 'Grupo N.º', valor: d.grupoTurno ?? null },
    { campo: 'Rotación N.º', valor: d.rotacionTurno ?? null },
    { campo: 'Calendario inhábil N.º', valor: d.calendarioInhabil ?? null },
    { campo: 'Descripción del día', valor: textoGuardado(d.descripcion) },
    { campo: 'Rotación anulada', valor: d.turnoAnulado === true },
    { campo: 'Motivo de anulación de rotación', valor: textoGuardado(d.motivoAnulacion) },
  ];
}

function compararServiciosDia(
  anteriores: DetalleServicio[], nuevos: DetalleServicio[]
): { servicios: CambioServicioComparacion[]; ambiguos: number } {
  const clave = (a: DetalleServicio) => JSON.stringify(camposServicio(a).map(c => c.valor));
  // Cancelar coincidencias exactas como multiconjunto, no como Set:
  // dos asignaciones iguales no cuentan como una sola.
  const disponibles = new Map<string, DetalleServicio[]>();
  for (const a of nuevos) {
    const k = clave(a);
    const grupo = disponibles.get(k) || [];
    grupo.push(a);
    disponibles.set(k, grupo);
  }
  const bajas: DetalleServicio[] = [];
  for (const a of anteriores) {
    const grupo = disponibles.get(clave(a));
    if (grupo?.length) grupo.pop();
    else bajas.push(a);
  }
  const altas: DetalleServicio[] = [];
  disponibles.forEach(grupo => altas.push(...grupo));

  const servicios: CambioServicioComparacion[] = [];
  let ambiguos = 0;
  const personas = [...new Set([...bajas, ...altas].map(a => a.personal))].sort((a, b) => a - b);
  for (const personal of personas) {
    const a = bajas.filter(x => x.personal === personal);
    const b = altas.filter(x => x.personal === personal);

    // Sin ID de continuidad entre versiones, solo inferir una modificación
    // cuando queda una única asignación distinta de cada lado para esa
    // persona y fecha. Si hay múltiples alternativas, mostrar bajas/altas
    // sin inventar un vínculo. Cambiar de persona es siempre baja y alta.
    if (a.length === 1 && b.length === 1) {
      servicios.push({
        tipo: 'MODIFICADO', antes: a[0], despues: b[0],
        campos: camposDistintos(camposServicio(a[0]), camposServicio(b[0])),
      });
      continue;
    }
    if (a.length && b.length) ambiguos++;
    for (const antes of a)
      servicios.push({ tipo: 'QUITADO', antes, despues: null, campos: [] });
    for (const despues of b)
      servicios.push({ tipo: 'AGREGADO', antes: null, despues, campos: [] });
  }
  return { servicios, ambiguos };
}

function compararPlanillasGuardadas(
  base: PlanillaServicioDetalle, nueva: PlanillaServicioDetalle
): ResultadoComparacionPlanillas {
  const resultado: ResultadoComparacionPlanillas = {
    base: base.planilla, nueva: nueva.planilla, dias: [],
    generales: camposDistintos(
      [{ campo: 'Observaciones de la planilla', valor: textoGuardado(base.planilla.observaciones) }],
      [{ campo: 'Observaciones de la planilla', valor: textoGuardado(nueva.planilla.observaciones) }]
    ),
    agregados: 0, quitados: 0, modificados: 0, diasConContexto: 0, ambiguos: 0,
  };
  const fechaISO = (fecha: string) => String(fecha).substring(0, 10);
  const diasBase = new Map<string, DiaServicio>();
  base.dias.forEach(d => diasBase.set(fechaISO(d.fecha), d));
  for (const d of [...nueva.dias].sort((a, b) => fechaISO(a.fecha).localeCompare(fechaISO(b.fecha)))) {
    const fecha = fechaISO(d.fecha);
    const anterior = diasBase.get(fecha);
    if (!anterior) throw new Error('Las versiones no contienen las mismas fechas.');
    const contexto = camposDistintos(camposDiaComparacion(anterior), camposDiaComparacion(d));
    const { servicios, ambiguos } = compararServiciosDia(anterior.asignaciones, d.asignaciones);
    if (!contexto.length && !servicios.length) continue;
    resultado.dias.push({ fecha, contexto, servicios, ambiguos });
    if (contexto.length) resultado.diasConContexto++;
    resultado.ambiguos += ambiguos;
    for (const s of servicios) {
      if (s.tipo === 'AGREGADO') resultado.agregados++;
      else if (s.tipo === 'QUITADO') resultado.quitados++;
      else resultado.modificados++;
    }
  }
  return resultado;
}

@Component({
  selector: 'app-abm-servicios-dti',
  templateUrl: './abm-servicios-dti.component.html',
  styleUrls: ['./abm-servicios-dti.component.scss'],
})
export class AbmServiciosDtiComponent implements OnInit {
  cargando = false;
  semana: ServicioSemana | null = null;
  dias: DiaServicioPorHorario[] = [];
  diaSeleccionado: DiaServicioPorHorario | null = null;
  fechaDesde = '';

  // PERSISTENCIA DE PLANILLA
  guardando = false;
  exportandoPlanilla: 'pdf' | 'png' | null = null;
  private claveSeleccionExportacion: string | null = null;
  diasExportacion: string[] = [];

  // HISTORIAL: vista independiente. Nunca reemplaza el editor semanal.
  historialAbierto = false;
  cargandoHistorial: 'LISTADO' | 'DETALLE' | 'COMPARACION' | null = null;
  fechaHistorial = '';
  historialVersiones: PlanillaServicio[] = [];
  detalleHistorial: PlanillaServicioDetalle | null = null;
  errorHistorial = '';
  comparacionAbierta = false;
  idBaseComparacion: number | null = null;
  idNuevaComparacion: number | null = null;
  comparacionResultado: ResultadoComparacionPlanillas | null = null;
  errorComparacion = '';

  faseCopiaSemana: 'PREVISUALIZANDO' | 'REVISION' | null = null;
  rol = '';
  faseConfirmacion: 'VALIDANDO' | 'REVISION' | 'CONFIRMANDO' | null = null;
  planilla: PlanillaServicio | null = null;
  observacionesPlanilla = '';
  advertenciasServidor: string[] = [];
  cambiosContexto: string[] = [];
  contextoNoDisponible = false;
  avisoContexto = '';
  requiereRecargar = false;
  private huellaGuardada = '';

  // RECTIFICACIONES: la planilla visible y la vigente son independientes.
  gestionRectificacion = false;
  operacionRectificacion: 'INICIANDO' | 'CANCELANDO' | null = null;
  planillaVigente: PlanillaServicio | null = null;
  rectificacionPendiente: PlanillaServicio | null = null;
  motivoRectificacion = '';
  avisoRectificacion = '';
  private origenRectificacion: PlanillaServicioDetalle | null = null;
  private diasConfiguracionActual: DiaServicioPorHorario[] = [];

  // ASIGNACION INDIVIDUAL
  personalSeleccionado: number | null = null;
  turnoSeleccionado: TurnoEdicion = 'MANANA';
  descripcionServicio = '';
  horaDesdeEspecial = '';
  horaHastaEspecial = '';
  finalizaDiaSiguienteEspecial = false;
  personalReemplazado: number | null = null;
  observaciones = '';

  // ASIGNACION MULTIPLE
  mostrarAsignacionMultiple = false;
  aplicandoMultiple = false;
  personalMultiple: number[] = [];
  diasMultiple: string[] = [];
  turnoMultiple: Turno = 'MANANA';
  observacionesMultiple = '';

  constructor(
    private wsdl: ServicioDTIService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Mismo origen del rol que utiliza Rotación de turnos.
    try {
      const personal = JSON.parse(Utils.getSession('personal') || '{}');
      this.rol = String(personal.rol || '').trim().toUpperCase();
    } catch {
      this.rol = '';
    }
    this.fechaDesde = this.obtenerLunesActual();
    this.consultarSemana();
  }

  // ======================================================
  // CONSULTA, RECUPERACION Y GUARDADO DE PLANILLAS
  // ======================================================

  get ocupado(): boolean {
    return this.cargando || this.guardando || this.aplicandoMultiple || this.gestionRectificacion ||
      this.faseConfirmacion !== null || this.faseCopiaSemana !== null ||
      this.exportandoPlanilla !== null || this.cargandoHistorial !== null;
  }

  get soloLectura(): boolean {
    return this.contextoNoDisponible ||
      (!!this.planilla && this.planilla.estado !== 'BORRADOR') ||
      (this.esRectificacion && !this.puedeOficializar);
  }

  get puedeEditar(): boolean {
    return !!this.semana && !this.historialAbierto && !this.soloLectura && !this.ocupado &&
      !this.requiereRecargar;
  }

  get puedeGuardarBorrador(): boolean {
    // Permitir actualizar un borrador sin cambios manuales: la API
    // vuelve a tomar nombres, jerarquías y demás datos vigentes.
    return this.puedeEditar && this.dias.length === 7 &&
      (!this.esRectificacion || (!!this.origenRectificacion &&
        this.motivoRectificacion.trim().length > 0 &&
        this.motivoRectificacion.trim().length <= 500));
  }

  get puedeOficializar(): boolean {
    return this.rol === 'DEVELOPER' || this.rol === 'MANAGER';
  }

  get esRectificacion(): boolean {
    return this.planilla?.estado === 'BORRADOR' &&
      this.planilla.version > 1 && this.planilla.planillaAnterior != null;
  }

  get mostrandoVigente(): boolean {
    return this.planilla?.estado === 'CONFIRMADA' && this.planilla.vigente === true;
  }

  get puedeIniciarRectificacion(): boolean {
    return this.puedeOficializar && !this.historialAbierto && this.mostrandoVigente &&
      !this.rectificacionPendiente && !this.avisoRectificacion &&
      !this.requiereRecargar && !this.ocupado &&
      !!this.planilla?.controlVersion;
  }

  private get tieneCambiosRespectoVigente(): boolean {
    return !!this.origenRectificacion &&
      this.huellaSolicitud(this.armarSolicitud()) !==
        this.huellaSolicitud(this.solicitudGuardada(this.origenRectificacion));
  }

  get motivoNoConfirmar(): string {
    if (!this.puedeOficializar) return 'No tiene permisos para confirmar.';
    if (this.historialAbierto) return 'Cierre el historial para confirmar la planilla.';
    if (!this.planilla) return 'Primero guarde el borrador de la semana.';
    if (this.planilla.estado !== 'BORRADOR') return 'La planilla no es un borrador.';
    if (this.esRectificacion) {
      if (!this.origenRectificacion ||
          this.planilla.planillaAnterior !== this.origenRectificacion.planilla.idPlanillaServicio)
        return 'No se pudo verificar la versión oficial de origen.';
      if (!this.motivoRectificacion.trim()) return 'Ingrese el motivo de rectificación.';
      if (!this.tieneCambiosRespectoVigente)
        return 'Realice algún cambio en la planilla u observaciones antes de confirmar.';
    } else if (this.planilla.version !== 1 || this.planilla.planillaAnterior != null) {
      return 'La relación de versiones no es válida.';
    }
    if (this.requiereRecargar) return 'Consulte nuevamente la semana para verificar su estado.';
    if (this.contextoNoDisponible) return 'Consulte la configuración vigente antes de confirmar.';
    if (this.ocupado) return 'Hay una operación en curso.';
    if (this.cambiosPendientes || this.cambiosContexto.length)
      return 'Guarde o actualice el borrador antes de confirmar.';
    if (this.dias.length !== 7 || !this.planilla.controlVersion)
      return 'La planilla no está completa. Consulte nuevamente la semana.';
    if (this.totalAsignaciones === 0) return 'Asigne al menos un servicio y guarde el borrador.';
    return '';
  }

  get puedeConfirmarPlanilla(): boolean {
    return !this.motivoNoConfirmar;
  }

  get estadoPlanillaTexto(): string {
    return this.esRectificacion ? 'BORRADOR DE RECTIFICACIÓN' : (this.planilla?.estado || 'SIN GUARDAR');
  }

  get cantidadPersonalAsignado(): number {
    const ids = new Set<number>();
    this.dias.forEach(d => d.asignaciones.forEach(a => ids.add(a.personal)));
    return ids.size;
  }

  fechaHoraTexto(fecha: string): string {
    const texto = this.fechaTexto(fecha);
    const hora = String(fecha).substring(11, 16);
    return texto + (hora ? ' ' + hora : '');
  }

  async consultarSemana(): Promise<void> {
    if (this.ocupado) return;
    const fecha = this.fechaDesde;
    if (!fecha || !this.esLunes(fecha)) {
      Swal.fire('Atención', 'Seleccione un lunes para iniciar la semana.', 'warning');
      return;
    }
    if (!(await this.confirmarCambiosPendientes())) {
      this.restaurarFechaConsulta();
      return;
    }
    const retomar = this.esRectificacion &&
      this.fechaISO(this.planilla!.fechaDesde) === fecha;
    await this.cargarSemana(fecha, retomar);
  }

  private restaurarFechaConsulta(): void {
    if (this.semana) this.fechaDesde = this.fechaISO(this.semana.fechaDesde);
  }

  private resultadoApi(response: any): any {
    return typeof response === 'string' ? JSON.parse(response) : response;
  }

  private errorApi(error: any, porDefecto: string): string {
    let respuesta = error?.error;
    if (typeof respuesta === 'string') {
      try { respuesta = JSON.parse(respuesta); } catch { respuesta = null; }
    }
    return respuesta?.message || (error instanceof Error ? error.message : '') || porDefecto;
  }

  private async consultarGuardada(fecha: string): Promise<PlanillaServicioDetalle | null> {
    try {
      const resultado = this.resultadoApi(
        await firstValueFrom(this.wsdl.obtenerPlanilla(fecha))
      );
      if (resultado?.code === '404') return null;
      if (resultado?.code !== '200' || !resultado.dato)
        throw new Error(resultado?.message || 'No fue posible consultar la planilla guardada.');
      this.validarPlanillaRecibida(resultado.dato, fecha);
      return resultado.dato as PlanillaServicioDetalle;
    } catch (error: any) {
      let respuesta = error?.error;
      if (typeof respuesta === 'string') {
        try { respuesta = JSON.parse(respuesta); } catch { respuesta = null; }
      }
      // Un 404 de IIS o una ruta inexistente no significa que no haya borrador.
      if (error?.status === 404 && respuesta?.code === '404') return null;
      throw error;
    }
  }

  private async consultarRectificacionGuardada(fecha: string): Promise<PlanillaServicioDetalle | null> {
    try {
      const resultado = this.resultadoApi(
        await firstValueFrom(this.wsdl.obtenerRectificacion(fecha))
      );
      if (resultado?.code === '404') return null;
      if (resultado?.code !== '200' || !resultado.dato)
        throw new Error(resultado?.message || 'No fue posible consultar la rectificación.');
      this.validarPlanillaRecibida(resultado.dato, fecha);
      return resultado.dato as PlanillaServicioDetalle;
    } catch (error: any) {
      let cuerpo = error?.error;
      if (typeof cuerpo === 'string') {
        try { cuerpo = JSON.parse(cuerpo); } catch { cuerpo = null; }
      }
      if (error?.status === 404 && cuerpo?.code === '404') return null;
      throw error;
    }
  }

  private validarVinculoRectificacion(
    datos: PlanillaServicioDetalle, origen: PlanillaServicio
  ): void {
    const p = datos.planilla;
    if (!origen || origen.estado !== 'CONFIRMADA' || !origen.vigente ||
        !origen.activo || p.estado !== 'BORRADOR' || p.vigente || !p.activo ||
        p.idPlanillaServicio === origen.idPlanillaServicio ||
        p.planillaAnterior !== origen.idPlanillaServicio || p.version <= origen.version ||
        p.fechaConfirmacion != null || p.usuarioConfirma != null ||
        !p.motivoRectificacion?.trim() ||
        this.fechaISO(p.fechaDesde) !== this.fechaISO(origen.fechaDesde) ||
        this.fechaISO(p.fechaHasta) !== this.fechaISO(origen.fechaHasta)) {
      throw new Error('El borrador de rectificación no corresponde a la planilla vigente.');
    }
  }

  async iniciarRectificacion(): Promise<void> {
    if (!this.puedeIniciarRectificacion || !this.planilla) return;
    const origen = this.planilla;
    const fecha = this.fechaISO(origen.fechaDesde);
    let enviado = false;
    this.gestionRectificacion = true;
    try {
      const respuesta = await Swal.fire({
        title: 'Iniciar rectificación',
        text: 'La versión ' + origen.version + ' seguirá vigente hasta confirmar la nueva planilla.',
        input: 'textarea',
        inputPlaceholder: 'Motivo de la rectificación (directiva, cambios de servicio, etc.)',
        inputAttributes: { maxlength: '500', 'aria-label': 'Motivo de rectificación' },
        inputValidator: valor => !String(valor || '').trim()
          ? 'Ingrese el motivo de rectificación.' :
          String(valor).trim().length > 500 ? 'Máximo 500 caracteres.' : undefined,
        showCancelButton: true,
        confirmButtonText: 'Crear borrador',
        cancelButtonText: 'Cancelar',
      });
      const motivo = String(respuesta.value || '').trim();
      if (!respuesta.isConfirmed || !motivo || motivo.length > 500 ||
          this.planilla !== origen || !this.puedeOficializar) return;

      const item: IniciarRectificacionServicio = {
        idPlanillaServicio: origen.idPlanillaServicio,
        controlVersion: origen.controlVersion,
        motivoRectificacion: motivo,
      };
      enviado = true;
      this.operacionRectificacion = 'INICIANDO';
      const resultado = this.resultadoApi(await firstValueFrom(this.wsdl.iniciarRectificacion(item)));
      if (resultado?.code !== '201' || !resultado.dato)
        throw new Error(resultado?.message || 'No se recibió el borrador de rectificación.');
      const borrador = resultado.dato as PlanillaServicioDetalle;
      this.validarPlanillaRecibida(borrador, fecha);
      this.validarVinculoRectificacion(borrador, origen);
      if (borrador.planilla.motivoRectificacion?.trim() !== motivo)
        throw new Error('No se pudo comprobar el motivo almacenado.');

      // Recuperar ambas versiones; si falla la consulta posterior, impedir
      // que el usuario vuelva a iniciar otra rectificación a ciegas.
      this.requiereRecargar = true;
      await this.cargarSemana(fecha, true);
    } catch (error: any) {
      this.tratarErrorRectificacion(error, enviado);
      this.operacionRectificacion = null;
      await Swal.fire('No se pudo completar la operación',
        this.errorApi(error, 'No fue posible iniciar la rectificación.') +
          (this.requiereRecargar ? ' Consulte nuevamente la semana.' : ''), 'warning');
    } finally {
      this.operacionRectificacion = null;
      this.gestionRectificacion = false;
    }
  }

  async continuarRectificacion(): Promise<void> {
    if (!this.puedeOficializar || this.historialAbierto || !this.mostrandoVigente ||
        !this.rectificacionPendiente || this.ocupado || this.requiereRecargar) return;
    await this.cargarSemana(this.fechaISO(this.planilla!.fechaDesde), true);
  }

  async volverPlanillaVigente(): Promise<void> {
    if (!this.esRectificacion || this.historialAbierto || this.ocupado) return;
    if (!(await this.confirmarCambiosPendientes())) return;
    await this.cargarSemana(this.fechaISO(this.planilla!.fechaDesde), false);
  }

  async cancelarRectificacion(): Promise<void> {
    if (!this.esRectificacion || !this.puedeOficializar || this.historialAbierto ||
        this.ocupado || this.requiereRecargar || !this.planilla) return;
    const borrador = this.planilla;
    const fecha = this.fechaISO(borrador.fechaDesde);
    let enviado = false;
    this.gestionRectificacion = true;
    try {
      const respuesta = await Swal.fire({
        title: '¿Cancelar el borrador de rectificación?',
        text: 'Se anulará la versión ' + borrador.version +
          '. Los cambios no guardados se perderán y la planilla oficial seguirá vigente.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Cancelar rectificación',
        cancelButtonText: 'Conservar borrador',
        confirmButtonColor: '#dc3545',
      });
      if (!respuesta.isConfirmed || this.planilla !== borrador || !this.puedeOficializar) return;

      enviado = true;
      this.operacionRectificacion = 'CANCELANDO';
      const resultado = this.resultadoApi(await firstValueFrom(this.wsdl.cancelarRectificacion({
        idPlanillaServicio: borrador.idPlanillaServicio,
        controlVersion: borrador.controlVersion,
      })));
      if (resultado?.code !== '200' || !resultado.dato)
        throw new Error(resultado?.message || 'No se recibió el resultado de cancelación.');
      const anulada = resultado.dato as PlanillaServicioDetalle;
      this.validarPlanillaRecibida(anulada, fecha);
      if (anulada.planilla.idPlanillaServicio !== borrador.idPlanillaServicio ||
          anulada.planilla.version !== borrador.version || anulada.planilla.vigente ||
          anulada.planilla.planillaAnterior !== borrador.planillaAnterior ||
          anulada.planilla.estado !== 'ANULADA' ||
          !anulada.planilla.controlVersion ||
          anulada.planilla.controlVersion === borrador.controlVersion)
        throw new Error('No se pudo verificar la cancelación de la rectificación.');

      this.requiereRecargar = true;
      await this.cargarSemana(fecha);
      this.operacionRectificacion = null;
      if (!this.requiereRecargar) {
        await Swal.fire('Rectificación cancelada',
          'El borrador fue anulado. La planilla oficial no fue modificada por esta cancelación.', 'success');
      }
    } catch (error: any) {
      this.tratarErrorRectificacion(error, enviado);
      this.operacionRectificacion = null;
      await Swal.fire('No se pudo completar la operación',
        this.errorApi(error, 'No fue posible cancelar la rectificación.') +
          (this.requiereRecargar ? ' Consulte nuevamente la semana antes de continuar.' : ''), 'warning');
    } finally {
      this.operacionRectificacion = null;
      this.gestionRectificacion = false;
    }
  }

  private tratarErrorRectificacion(error: any, enviado: boolean): void {
    if (error?.status === 409 ||
        (enviado && (error?.status === 0 || error?.status >= 500 ||
          typeof error?.status !== 'number'))) {
      this.requiereRecargar = true;
    }
  }

  private validarPlanillaRecibida(datos: PlanillaServicioDetalle, fecha: string): void {
    const p = datos?.planilla;
    if (!p || !(p.idPlanillaServicio > 0) ||
        this.fechaISO(p.fechaDesde) !== this.fechaISO(fecha) ||
        this.fechaISO(p.fechaHasta) !== this.sumarDias(fecha, 6) ||
        !['BORRADOR', 'CONFIRMADA', 'RECTIFICADA', 'ANULADA'].includes(p.estado) ||
        (p.estado === 'BORRADOR' && (typeof p.controlVersion !== 'string' || !p.controlVersion)) ||
        !Array.isArray(datos.dias) || datos.dias.some(d => !Array.isArray(d?.asignaciones))) {
      throw new Error('La API devolvió una planilla incompleta. No se reemplazaron los datos actuales.');
    }
    this.validarSieteDias(datos.dias, fecha);
  }

  private validarSieteDias(dias: { fecha: string }[], fecha: string): void {
    if (!Array.isArray(dias) || dias.length !== 7 ||
        dias.some(d => !d?.fecha) ||
        Array.from({ length: 7 }, (_, i) => this.sumarDias(fecha, i))
          .some(f => dias.filter(d => this.fechaISO(d.fecha) === f).length !== 1)) {
      throw new Error('La semana recibida no contiene los siete días esperados.');
    }
  }

  private prepararDiasActuales(semana: ServicioSemana): DiaServicioPorHorario[] {
    return semana.dias.map((dia): DiaServicioPorHorario => {
      const turnoAnulado = dia.turnoAnulado === true;
      const tipoDia = turnoAnulado ? 'LABORABLE' : dia.tipoDia;
      const modalidad: ModalidadHorario = tipoDia === 'TURNO' ? 'TURNO' :
        tipoDia === 'INHABIL' ? 'INHABIL' : 'LABORABLE';
      return {
        ...dia,
        tipoDia,
        tipoDiaOriginal: tipoDia,
        modalidadManana: modalidad,
        modalidadTarde: modalidad,
        modalidadMananaOriginal: modalidad,
        modalidadTardeOriginal: modalidad,
        turnoAnulado,
        motivoAnulacion: dia.motivoAnulacion ?? null,
        generaTurno: turnoAnulado ? false : dia.generaTurno,
        rotacionTurno: turnoAnulado ? null : dia.rotacionTurno,
        grupoTurno: turnoAnulado ? null : dia.grupoTurno,
        nombreGrupo: turnoAnulado ? null : dia.nombreGrupo,
        integrantesGrupo: turnoAnulado ? [] : dia.integrantesGrupo,
        asignaciones: [],
      };
    }).sort((a, b) => this.fechaISO(a.fecha).localeCompare(this.fechaISO(b.fecha)));
  }

  private async cargarSemana(fecha: string, abrirRectificacion = false): Promise<void> {
    this.cerrarSeleccionExportacion();
    this.limpiarHistorial();
    this.cargando = true;
    try {
      // Primero buscar el documento ya guardado.
      // Solo se prepara una nueva semana cuando la API informa que no existe.
      const oficial = await this.consultarGuardada(fecha);
      let guardada = oficial;
      let pendiente: PlanillaServicioDetalle | null = null;
      let avisoRectificacion = '';
      let configuracion: DiaServicioPorHorario[] = [];
      const vigente = oficial?.planilla.estado === 'CONFIRMADA' &&
        oficial.planilla.vigente ? oficial : null;

      if (vigente && this.puedeOficializar) {
        try {
          pendiente = await this.consultarRectificacionGuardada(fecha);
          if (pendiente) this.validarVinculoRectificacion(pendiente, vigente.planilla);
        } catch (error: any) {
          pendiente = null;
          avisoRectificacion = this.errorApi(error, 'No se pudo consultar la rectificación pendiente.');
        }
      }

      const abrirBorradorRectificacion = !!(abrirRectificacion && vigente && pendiente);
      if (abrirBorradorRectificacion) {
        guardada = pendiente;
      }
      if (abrirRectificacion && !abrirBorradorRectificacion) {
        avisoRectificacion = avisoRectificacion ||
          'No hay una rectificación pendiente para abrir. Se muestra la planilla disponible.';
      }

      let semana: ServicioSemana;
      let dias: DiaServicioPorHorario[];
      let contextoNoDisponible = false;
      let cambiosContexto: string[] = [];
      let avisoContexto = '';

      if (guardada && guardada.planilla.estado !== 'BORRADOR') {
        // Las planillas históricas deben conservar sus datos originales,
        // sin incorporar grupos, horarios o licencias actuales.
        dias = this.diasHistoricos(guardada);
        semana = this.semanaHistorica(guardada, dias);
      } else {
        try {
          const resultado = this.resultadoApi(
            await firstValueFrom(this.wsdl.previsualizar(fecha))
          );
          if (resultado?.code !== '200' || !resultado.dato)
            throw new Error(resultado?.message || 'No fue posible preparar la semana.');
          semana = resultado.dato as ServicioSemana;

          if (this.fechaISO(semana.fechaDesde) !== fecha ||
              this.fechaISO(semana.fechaHasta) !== this.sumarDias(fecha, 6))
            throw new Error('La previsualización no corresponde al período solicitado.');

          this.validarSieteDias(semana.dias, fecha);

          configuracion = this.prepararDiasActuales(semana);
          dias = configuracion.map(d => ({ ...d, asignaciones: [] }));

          if (guardada && abrirBorradorRectificacion) {
            // No incorporar automáticamente modificaciones del calendario,
            // grupos ni datos institucionales a los días históricos.
            dias = this.diasHistoricos(guardada).map(d => {
              const actual = configuracion.find(a => this.fechaISO(a.fecha) === d.fecha)!;
              return {
                ...d,
                integrantesGrupo: [...actual.integrantesGrupo],
                personalConLicencia: [...actual.personalConLicencia],
                personalDisponible: [...actual.personalDisponible],
                advertencias: [...actual.advertencias],
              };
            });
          }

          if (guardada && !abrirBorradorRectificacion) {
            cambiosContexto = this.incorporarBorrador(dias, guardada);
          }
        } catch (error: any) {
          if (!guardada) throw error;
          // Si no podemos comprobar las condiciones vigentes, mostrar
          // igualmente el borrador, pero impedir su edición y guardado.
          contextoNoDisponible = true;
          dias = this.diasHistoricos(guardada);
          semana = this.semanaHistorica(guardada, dias);
          avisoContexto = this.errorApi(error, 'No se pudo validar la configuración vigente.');
        }
      }

      // No modificar la pantalla anterior hasta completar la consulta.
      this.semana = semana;
      this.dias = dias;
      this.planilla = guardada?.planilla ?? null;
      this.planillaVigente = vigente?.planilla ?? null;
      this.rectificacionPendiente = pendiente?.planilla ?? null;
      this.origenRectificacion = abrirBorradorRectificacion ? vigente : null;
      this.motivoRectificacion = guardada?.planilla.motivoRectificacion ?? '';
      this.avisoRectificacion = avisoRectificacion;
      this.diasConfiguracionActual = configuracion;
      this.observacionesPlanilla = guardada?.planilla.observaciones ?? '';
      this.advertenciasServidor = guardada?.advertencias || [];
      this.cambiosContexto = cambiosContexto;
      this.contextoNoDisponible = contextoNoDisponible;
      this.avisoContexto = avisoContexto;
      this.requiereRecargar = false;
      this.fechaDesde = this.fechaISO(semana.fechaDesde);

      // Comparar con lo guardado, no con un borrador vacío:
      // también detecta eliminaciones y cambios de modalidad/observaciones.
      this.huellaGuardada = guardada
        ? this.huellaSolicitud(this.solicitudGuardada(guardada))
        : this.huellaSolicitud(this.armarSolicitud());

      const hoy = this.fechaLocalActual();
      this.diaSeleccionado = this.dias.find(d => this.fechaISO(d.fecha) === hoy) ||
        this.dias[0] || null;

      this.limpiarFormulario();
      this.reiniciarAsignacionMultiple();
    } catch (error: any) {
      this.restaurarFechaConsulta();
      Swal.fire('Error', this.errorApi(error, 'No fue posible consultar la semana.'), 'error');
    } finally {
      this.cargando = false;
    }
  }

  private diasHistoricos(datos: PlanillaServicioDetalle): DiaServicioPorHorario[] {
    return datos.dias.map(d => {
      const fecha = this.fechaISO(d.fecha);
      const numeroDia = new Date(fecha + 'T00:00:00Z').getUTCDay();
      return {
        ...d,
        fecha,
        nombreDia: ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO'][numeroDia],
        esFinDeSemana: numeroDia === 0 || numeroDia === 6,
        esFeriado: d.calendarioInhabil != null,
        generaTurno: d.tipoDia === 'TURNO',
        tipoDiaOriginal: d.tipoDia,
        modalidadMananaOriginal: d.modalidadManana,
        modalidadTardeOriginal: d.modalidadTarde,
        integrantesGrupo: [],
        personalConLicencia: [],
        personalDisponible: [],
        advertencias: [],
        asignaciones: d.asignaciones.map(a => this.asignacionRecibida(a)),
      } as DiaServicioPorHorario;
    }).sort((a, b) => this.fechaISO(a.fecha).localeCompare(this.fechaISO(b.fecha)));
  }

  private semanaHistorica(
    datos: PlanillaServicioDetalle, dias: DiaServicioPorHorario[]
  ): ServicioSemana {
    // La consulta institucional no reconstruye disponibilidad histórica
    // a partir de datos actuales que podrían haber cambiado.
    return {
      fechaDesde: datos.planilla.fechaDesde,
      fechaHasta: datos.planilla.fechaHasta,
      dias,
      personal: [],
      horarios: [],
      licencias: [],
      advertencias: [],
    } as ServicioSemana;
  }

  private asignacionRecibida(item: DetalleServicio): AsignacionServicio {
    return {
      ...item,
      horaDesde: this.normalizarHora(item.horaDesde),
      horaHasta: this.normalizarHora(item.horaHasta),
    } as AsignacionServicio;
  }

  private normalizarHora(hora: string | null | undefined): string | null {
    if (!hora) return null;
    return /^\d{2}:\d{2}:00$/.test(hora) ? hora.substring(0, 5) : hora;
  }

  private incorporarBorrador(
    dias: DiaServicioPorHorario[], datos: PlanillaServicioDetalle
  ): string[] {
    const avisos: string[] = [];
    for (const dia of dias) {
      const anterior = datos.dias.find(d => this.fechaISO(d.fecha) === this.fechaISO(dia.fecha))!;
      const cambioContexto = (dia.calendarioInhabil ?? null) !== anterior.calendarioInhabil ||
        (dia.rotacionTurno ?? null) !== anterior.rotacionTurno ||
        (dia.grupoTurno ?? null) !== anterior.grupoTurno ||
        dia.turnoAnulado !== anterior.turnoAnulado;

      // Mantener las modalidades guardadas siempre que sigan siendo válidas.
      const admiteManana = this.opcionesModalidad(dia, 'MANANA').includes(anterior.modalidadManana);
      const admiteTarde = this.opcionesModalidad(dia, 'TARDE').includes(anterior.modalidadTarde);
      const mantieneTurno = !this.tieneGrupoVigente(dia) ||
        anterior.modalidadManana === 'TURNO' || anterior.modalidadTarde === 'TURNO';

      if (admiteManana && admiteTarde && mantieneTurno) {
        dia.modalidadManana = anterior.modalidadManana;
        dia.modalidadTarde = anterior.modalidadTarde;
      } else {
        avisos.push(this.fechaTexto(dia.fecha) +
          ': las modalidades guardadas ya no corresponden a la configuración vigente.');
      }

      dia.tipoDia = this.tieneHorarioTurno(dia) ? 'TURNO' :
        (dia.modalidadManana === 'LABORABLE' || dia.modalidadTarde === 'LABORABLE')
          ? 'LABORABLE' : 'INHABIL';

      if (cambioContexto) {
        const antes = anterior.turnoAnulado ? 'Turno anulado' : (anterior.nombreGrupo || 'Sin grupo');
        const ahora = dia.turnoAnulado ? 'Turno anulado' : (dia.nombreGrupo || 'Sin grupo');
        avisos.push(this.fechaTexto(dia.fecha) +
          ': cambió el calendario o la rotación (' + antes + ' → ' + ahora + ').');
      }

      // Nunca descartar una asignación por un cambio de configuración.
      dia.asignaciones = anterior.asignaciones.map(a => this.asignacionRecibida(a));
    }
    return avisos;
  }

  private detalleSolicitud(item: AsignacionServicio | DetalleServicio): GuardarDetalleServicio {
    return {
      personal: item.personal,
      tipoServicio: item.tipoServicio as GuardarDetalleServicio['tipoServicio'],
      turno: (item.turno ?? null) as Turno | null,
      horaDesde: this.normalizarHora(item.horaDesde),
      horaHasta: this.normalizarHora(item.horaHasta),
      finalizaDiaSiguiente: item.finalizaDiaSiguiente === true,
      descripcion: item.descripcion?.trim() || null,
      personalReemplazado: item.personalReemplazado ?? null,
      observaciones: item.observaciones?.trim() || null,
    };
  }

  private diaSolicitud(dia: DiaServicioPorHorario | DiaServicio): GuardarDiaServicio {
    const asignaciones: (AsignacionServicio | DetalleServicio)[] = dia.asignaciones;

    return {
      fecha: this.fechaISO(dia.fecha),
      modalidadManana: dia.modalidadManana,
      modalidadTarde: dia.modalidadTarde,
      calendarioInhabil: dia.calendarioInhabil ?? null,
      rotacionTurno: dia.rotacionTurno ?? null,
      grupoTurno: dia.grupoTurno ?? null,
      turnoAnulado: dia.turnoAnulado === true,
      asignaciones: asignaciones.map(a => this.detalleSolicitud(a)),
    };
  }

  private armarSolicitud(): GuardarBorradorServicio {
    return {
      idPlanillaServicio: this.planilla?.idPlanillaServicio ?? null,
      controlVersion: this.planilla?.controlVersion ?? null,
      fechaDesde: this.fechaISO(this.semana?.fechaDesde || ''),
      observaciones: this.observacionesPlanilla.trim() || null,
      dias: this.dias.map(d => this.diaSolicitud(d)),
    };
  }

  private solicitudGuardada(datos: PlanillaServicioDetalle): GuardarBorradorServicio {
    return {
      idPlanillaServicio: datos.planilla.idPlanillaServicio,
      controlVersion: datos.planilla.controlVersion,
      fechaDesde: this.fechaISO(datos.planilla.fechaDesde),
      observaciones: datos.planilla.observaciones?.trim() || null,
      dias: datos.dias.map(d => this.diaSolicitud(d)),
    };
  }

  private huellaSolicitud(solicitud: GuardarBorradorServicio): string {
    // El token de concurrencia no es un cambio realizado por el usuario.
    return JSON.stringify({
      fechaDesde: solicitud.fechaDesde,
      observaciones: solicitud.observaciones,
      dias: solicitud.dias.map(d => ({
        ...d,
        asignaciones: [...d.asignaciones].sort((a, b) =>
          JSON.stringify(a).localeCompare(JSON.stringify(b))),
      })).sort((a, b) => a.fecha.localeCompare(b.fecha)),
    });
  }

  private huellaDia(dia: DiaServicioPorHorario | DiaServicio): string {
    const solicitud = this.diaSolicitud(dia);
    return JSON.stringify({
      ...solicitud,
      asignaciones: [...solicitud.asignaciones].sort((a, b) =>
        JSON.stringify(a).localeCompare(JSON.stringify(b))),
    });
  }

  diaSinCambiosOficiales(dia: DiaServicioPorHorario): boolean {
    if (!this.esRectificacion || !this.origenRectificacion) return false;
    const original = this.origenRectificacion.dias.find(d =>
      this.fechaISO(d.fecha) === this.fechaISO(dia.fecha));
    return !!original && this.huellaDia(dia) === this.huellaDia(original);
  }

  requiereActualizarDia(dia: DiaServicioPorHorario): boolean {
    if (!this.esRectificacion || this.contextoNoDisponible) return false;
    const actual = this.diasConfiguracionActual.find(d =>
      this.fechaISO(d.fecha) === this.fechaISO(dia.fecha));
    if (!actual) return true;
    if ((dia.calendarioInhabil ?? null) !== (actual.calendarioInhabil ?? null) ||
        (dia.rotacionTurno ?? null) !== (actual.rotacionTurno ?? null) ||
        (dia.grupoTurno ?? null) !== (actual.grupoTurno ?? null) ||
        dia.turnoAnulado !== actual.turnoAnulado) return true;
    return !this.opcionesModalidad(actual, 'MANANA').includes(dia.modalidadManana) ||
      !this.opcionesModalidad(actual, 'TARDE').includes(dia.modalidadTarde) ||
      (this.tieneGrupoVigente(actual) && !this.tieneHorarioTurno(dia));
  }

  puedeEditarDia(dia: DiaServicioPorHorario | null): boolean {
    return !!dia && this.puedeEditar && !this.requiereActualizarDia(dia);
  }

  async actualizarContextoDia(dia: DiaServicioPorHorario): Promise<void> {
    if (!this.puedeEditar || !this.esRectificacion || !this.requiereActualizarDia(dia)) return;
    const actual = this.diasConfiguracionActual.find(d =>
      this.fechaISO(d.fecha) === this.fechaISO(dia.fecha));
    if (!actual) return;
    const confirmacion = await Swal.fire({
      title: '¿Actualizar configuración de este día?',
      text: 'Se aplicará la configuración vigente a ' + this.fechaTexto(dia.fecha) +
        '. Las asignaciones se conservarán para que pueda revisarlas y corregirlas. Los demás días no cambiarán.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Actualizar día',
      cancelButtonText: 'Cancelar',
    });
    if (!confirmacion.isConfirmed || !this.puedeEditar || !this.dias.includes(dia)) return;

    const nuevo: DiaServicioPorHorario = { ...actual,
      asignaciones: dia.asignaciones.map(a => ({ ...a })) };
    if (this.opcionesModalidad(actual, 'MANANA').includes(dia.modalidadManana) &&
        this.opcionesModalidad(actual, 'TARDE').includes(dia.modalidadTarde) &&
        (!this.tieneGrupoVigente(actual) || this.tieneHorarioTurno(dia))) {
      nuevo.modalidadManana = dia.modalidadManana;
      nuevo.modalidadTarde = dia.modalidadTarde;
    }
    nuevo.tipoDia = this.tieneHorarioTurno(nuevo) ? 'TURNO' :
      (nuevo.modalidadManana === 'LABORABLE' || nuevo.modalidadTarde === 'LABORABLE')
        ? 'LABORABLE' : 'INHABIL';

    this.dias = this.dias.map(d => d === dia ? nuevo : d);
    if (this.diaSeleccionado === dia) this.diaSeleccionado = nuevo;
    this.cambiosContexto = [...new Set([...this.cambiosContexto,
      this.fechaTexto(dia.fecha) + ': se actualizó expresamente la configuración de este día.'])];
    this.reiniciarAsignacionMultiple();
    this.limpiarFormulario();
  }

  private problemasAsignacion(dia: DiaServicioPorHorario, item: AsignacionServicio): string[] {
    if (this.soloLectura || this.diaSinCambiosOficiales(dia)) return [];
    const problemas: string[] = [];
    if (!dia.personalDisponible.includes(item.personal) ||
        dia.personalConLicencia.includes(item.personal)) {
      problemas.push('El personal ya no está disponible.');
    }

    if (item.tipoServicio !== 'ESPECIAL') {
      const turno = item.turno as Turno | null;
      if (!turno || !this.puedeAsignarHorario(dia, turno)) {
        problemas.push('El horario ya no está habilitado.');
      } else {
        const tipo = this.modalidadHorario(dia, turno) === 'TURNO' ? 'TURNO' : 'HABITUAL';
        if (item.tipoServicio !== tipo) problemas.push('Cambió la modalidad de este horario.');
        const horario = this.obtenerHorario(dia, turno);
        if (!horario ||
            this.normalizarHora(horario.horaDesde) !== this.normalizarHora(item.horaDesde) ||
            this.normalizarHora(horario.horaHasta) !== this.normalizarHora(item.horaHasta)) {
          problemas.push('El horario guardado no coincide con el configurado.');
        }
      }
      if (item.personalReemplazado != null &&
          (item.tipoServicio !== 'TURNO' ||
           !dia.integrantesGrupo.includes(item.personalReemplazado))) {
        problemas.push('El reemplazo no corresponde al grupo vigente.');
      }
    }

    if (this.licenciaDiaSiguiente(dia, item.personal, item.finalizaDiaSiguiente === true))
      problemas.push('El personal tiene licencia al día siguiente.');

    const conflicto = this.conflictoHorario(dia, item.personal, item.horaDesde,
      item.horaHasta, item.finalizaDiaSiguiente === true, item.turno as Turno | null, item);
    if (conflicto) problemas.push(conflicto);

    if (item.personalReemplazado != null) {
      const conflictoReemplazo = this.conflictoHorario(dia, item.personalReemplazado,
        item.horaDesde, item.horaHasta, item.finalizaDiaSiguiente === true, item.turno as Turno | null, item);
      if (conflictoReemplazo) problemas.push('Reemplazo: ' + conflictoReemplazo);
    }

    return problemas;
  }

  get problemasBorrador(): string[] {
    if (this.soloLectura) return [];
    const problemas: string[] = [];
    for (const dia of this.dias) {
      if (this.diaSinCambiosOficiales(dia)) continue;
      if (this.requiereActualizarDia(dia)) {
        problemas.push(this.fechaTexto(dia.fecha) + ': actualice la configuración del día editado.');
        continue;
      }
      if (this.tieneHorarioTurno(dia) && !this.tieneGrupoVigente(dia))
        problemas.push(this.fechaTexto(dia.fecha) + ': falta una rotación vigente.');
      for (const a of dia.asignaciones) {
        for (const problema of this.problemasAsignacion(dia, a))
          problemas.push(this.fechaTexto(dia.fecha) + ' · ' + a.apellidoPersonal + ', ' + a.nombrePersonal + ': ' + problema);
      }
    }
    return [...new Set(problemas)];
  }

  // ======================================================
  // COPIAR SEMANA ANTERIOR
  // Solo previsualiza e incorpora al editor local.
  // GuardarBorrador sigue siendo la unica operacion que persiste.
  // ======================================================

  get puedeCopiarSemana(): boolean {
    return this.puedeEditar && this.dias.length === 7 && !this.esRectificacion &&
      (!this.planilla || (this.planilla.estado === 'BORRADOR' &&
        this.planilla.version === 1 && this.planilla.planillaAnterior == null)) &&
      ['DEVELOPER', 'MANAGER', 'ADMINISTRADOR'].includes(this.rol);
  }

  async copiarSemanaAnterior(): Promise<void> {
    if (!this.puedeCopiarSemana) return;

    const solicitud: CopiarSemanaServicio = this.armarSolicitud();
    const fotoEditor = JSON.stringify(solicitud);
    this.faseCopiaSemana = 'PREVISUALIZANDO';

    try {
      const respuesta = this.resultadoApi(
        await firstValueFrom(this.wsdl.previsualizarCopiaSemana(solicitud))
      );

      if (respuesta?.code !== '200') {
        throw new Error(respuesta?.message || 'No fue posible preparar la copia semanal.');
      }

      const datos = respuesta.dato as ResultadoCopiaSemanaServicio;
      this.validarRespuestaCopiaSemana(datos, solicitud);

      this.faseCopiaSemana = 'REVISION';

      if (!(await this.revisarCopiaSemana(datos))) return;

      // No incorporar a otra semana ni sobre un editor modificado
      // durante la consulta y revisión.
      if (JSON.stringify(this.armarSolicitud()) !== fotoEditor ||
          this.soloLectura || this.esRectificacion || this.requiereRecargar) {
        throw new Error('Cambió el contenido de la semana. Vuelva a previsualizar la copia.');
      }

      // Preparar todas las incorporaciones antes de modificar el editor.
      // No se elimina ni reemplaza ninguna asignación existente.
      const pendientes = datos.copiables.map(propuesta => {
        const dia = this.dias.find(d =>
          this.fechaISO(d.fecha) === this.fechaISO(propuesta.fechaDestino))!;
        const asignacion = this.asignacionRecibida(propuesta.detalle);
        const problemas = this.problemasAsignacion(dia, asignacion);
        if (problemas.length) {
          throw new Error('Revise la configuración actual de ' + this.fechaTexto(dia.fecha) +
            '. ' + problemas.join(' ') + ' Consulte nuevamente la semana si cambió la disponibilidad.');
        }
        return { dia, asignacion };
      });

      for (const pendiente of pendientes) {
        pendiente.dia.asignaciones.push(pendiente.asignacion);
      }

      // Mantener la huella guardada y el ROWVERSION sin cambios.
      // La pantalla detectará que hay nuevas asignaciones sin guardar.
      this.advertenciasServidor = datos.advertencias;

      await Swal.fire({
        title: 'Servicios copiados',
        text: 'Se incorporaron ' + pendientes.length + ' asignaciones habituales y se conservaron las existentes. ' +
          'Revise la semana y presione Guardar borrador para almacenar los cambios.',
        icon: datos.advertencias.length ? 'warning' : 'success',
      });
    } catch (error: any) {
      // La previsualización es de solo lectura. Un fallo no implica
      // un guardado incierto ni la pérdida de las asignaciones locales.
      this.faseCopiaSemana = 'REVISION';
      await Swal.fire({
        title: error?.status === 404 ? 'Sin planilla anterior confirmada' : 'No se pudo copiar la semana',
        text: this.errorApi(error, 'No fue posible preparar la copia semanal.') +
          ' La edición actual no se reemplazó.',
        icon: 'warning',
      });
    } finally {
      this.faseCopiaSemana = null;
    }
  }

  private validarRespuestaCopiaSemana(
    datos: ResultadoCopiaSemanaServicio, solicitud: CopiarSemanaServicio
  ): void {
    const fechaDesde = solicitud.fechaDesde;
    const error = 'La previsualización recibida no corresponde al borrador solicitado.';
    if (!datos || !datos.origen ||
        datos.origen.estado !== 'CONFIRMADA' || datos.origen.vigente !== true ||
        datos.origen.activo !== true ||
        this.fechaISO(datos.origen.fechaDesde) !== this.sumarDias(fechaDesde, -7) ||
        this.fechaISO(datos.origen.fechaHasta) !== this.sumarDias(fechaDesde, -1) ||
        this.fechaISO(datos.fechaDesde) !== fechaDesde ||
        this.fechaISO(datos.fechaHasta) !== this.sumarDias(fechaDesde, 6) ||
        datos.idPlanillaServicio !== solicitud.idPlanillaServicio ||
        datos.controlVersion !== solicitud.controlVersion ||
        datos.totalExistentes !== solicitud.dias.reduce((n, d) => n + d.asignaciones.length, 0) ||
        !Array.isArray(datos.copiables) || !Array.isArray(datos.omitidas) ||
        !Array.isArray(datos.advertencias) ||
        datos.advertencias.some(a => typeof a !== 'string') ||
        datos.totalCopiables !== datos.copiables.length ||
        datos.totalOmitidas !== datos.omitidas.length ||
        datos.totalOrigen !== datos.totalCopiables + datos.totalOmitidas) {
      throw new Error(error);
    }

    const claves = new Set<string>();
    for (const propuesta of datos.copiables) {
      if (!propuesta || !propuesta.detalle) throw new Error(error);
      const fecha = this.fechaISO(propuesta.fechaDestino);
      const dia = solicitud.dias.find(d => d.fecha === fecha);
      const a = propuesta.detalle;
      const turno = a.turno;
      if (!dia || this.sumarDias(this.fechaISO(propuesta.fechaOrigen), 7) !== fecha ||
          a.tipoServicio !== 'HABITUAL' || (turno !== 'MANANA' && turno !== 'TARDE') ||
          !Number.isInteger(a.personal) || a.personal <= 0 ||
          a.idDetalleServicio !== 0 || a.diaServicio !== 0 ||
          a.esReemplazo || a.personalReemplazado != null || a.finalizaDiaSiguiente ||
          !a.horaDesde || !a.horaHasta || a.activo !== true ||
          (turno === 'MANANA' ? dia.modalidadManana : dia.modalidadTarde) !== 'LABORABLE' ||
          dia.asignaciones.some(d => d.personal === a.personal && d.turno === a.turno)) {
        throw new Error(error);
      }
      const clave = fecha + '|' + a.personal + '|' + turno;
      if (claves.has(clave)) throw new Error('La previsualización contiene asignaciones repetidas.');
      claves.add(clave);
    }

    for (const omision of datos.omitidas) {
      if (!omision || typeof omision.motivo !== 'string' ||
          !solicitud.dias.some(d => d.fecha === this.fechaISO(omision.fechaDestino)) ||
          this.sumarDias(this.fechaISO(omision.fechaOrigen), 7) !== this.fechaISO(omision.fechaDestino)) {
        throw new Error(error);
      }
    }
  }

  private async revisarCopiaSemana(datos: ResultadoCopiaSemanaServicio): Promise<boolean> {
    // Todos los nombres, motivos y avisos de la API se escriben
    // como texto; no se concatenan como HTML activo.
    const contenido = document.createElement('div');
    contenido.className = 'text-start';

    const origen = document.createElement('p');
    origen.textContent = 'Origen: ' + this.fechaTexto(datos.origen.fechaDesde) +
      ' al ' + this.fechaTexto(datos.origen.fechaHasta) +
      ' · Versión confirmada N.º ' + datos.origen.version + '.';
    contenido.appendChild(origen);

    const resumen = document.createElement('p');
    resumen.className = 'fw-semibold';
    resumen.textContent = 'A incorporar: ' + datos.totalCopiables +
      ' · Conservadas en destino: ' + datos.totalExistentes +
      ' · Omitidas: ' + datos.totalOmitidas + '.';
    contenido.appendChild(resumen);

    const desplazable = document.createElement('div');
    desplazable.style.maxHeight = '350px';
    desplazable.style.overflowY = 'auto';

    const agregarLista = (titulo: string, items: string[], color: string): void => {
      if (!items.length) return;
      const etiqueta = document.createElement('strong');
      etiqueta.className = color;
      etiqueta.textContent = titulo + ' (' + items.length + ')';
      desplazable.appendChild(etiqueta);
      const lista = document.createElement('ul');
      lista.className = 'small mt-2 mb-3 ps-4';
      for (const texto of items) {
        const li = document.createElement('li');
        li.className = 'mb-1';
        li.textContent = texto;
        lista.appendChild(li);
      }
      desplazable.appendChild(lista);
    };

    agregarLista('Servicios habituales compatibles', datos.copiables.map(p =>
      this.fechaTexto(p.fechaDestino) + ' · ' +
      p.detalle.apellidoPersonal + ', ' + p.detalle.nombrePersonal +
      ' · ' + (p.detalle.turno === 'MANANA' ? 'Mañana' : 'Tarde') +
      ' · ' + this.normalizarHora(p.detalle.horaDesde) +
      ' a ' + this.normalizarHora(p.detalle.horaHasta)), 'text-success');

    agregarLista('Servicios que no se copiarán', datos.omitidas.map(o =>
      this.fechaTexto(o.fechaDestino) + ' · ' + o.apellidoPersonal + ', ' +
      o.nombrePersonal + (o.turno ? ' · ' + (o.turno === 'MANANA' ? 'Mañana' : 'Tarde') : '') +
      ' · ' + o.motivo), 'text-danger');

    agregarLista('Advertencias', datos.advertencias, 'text-warning');
    contenido.appendChild(desplazable);

    const nota = document.createElement('p');
    nota.className = 'small mt-3 mb-0';
    nota.textContent = datos.totalCopiables
      ? 'Solo se incorporarán las asignaciones compatibles al editor. Las anteriores seguirán intactas. Para almacenarlas, guardá el borrador.'
      : 'No hay asignaciones nuevas compatibles. La semana quedará como está.';
    contenido.appendChild(nota);

    const resultado = await Swal.fire({
      title: 'Copiar semana anterior',
      html: contenido,
      icon: datos.totalCopiables ? 'question' : 'info',
      showCancelButton: datos.totalCopiables > 0,
      confirmButtonText: datos.totalCopiables ? 'Incorporar al borrador' : 'Cerrar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#198754',
      allowOutsideClick: false,
      focusCancel: datos.totalCopiables > 0,
      width: 760,
    });

    return datos.totalCopiables > 0 && resultado.isConfirmed;
  }

  // ======================================================
  // ETAPA 18: HISTORIAL DE PLANILLAS
  // Consultar exclusivamente las instantáneas persistidas.
  // ======================================================

  get puedeAbrirHistorial(): boolean {
    return this.puedeOficializar && !!this.semana &&
      !this.historialAbierto && !this.ocupado;
  }

  async abrirHistorial(): Promise<void> {
    if (!this.puedeAbrirHistorial || !this.semana) return;

    this.cerrarSeleccionExportacion();
    this.historialAbierto = true;
    this.fechaHistorial = this.fechaISO(this.semana.fechaDesde);
    await this.recargarHistorial();
  }

  cerrarHistorial(): void {
    if (this.ocupado) return;
    this.limpiarHistorial();
  }

  private limpiarHistorial(): void {
    this.limpiarComparacion();
    this.historialAbierto = false;
    this.fechaHistorial = '';
    this.historialVersiones = [];
    this.detalleHistorial = null;
    this.errorHistorial = '';
    this.cargandoHistorial = null;
  }

  private invalidarHistorial(mensaje: string): void {
    this.limpiarComparacion();
    this.historialVersiones = [];
    this.detalleHistorial = null;
    this.errorHistorial = mensaje;
  }

  private cabeceraHistorialValida(p: PlanillaServicio, fecha: string): boolean {
    if (!p || !Number.isInteger(p.idPlanillaServicio) || p.idPlanillaServicio <= 0 ||
        !Number.isInteger(p.version) || p.version <= 0 || p.activo !== true ||
        this.fechaISO(p.fechaDesde) !== fecha ||
        this.fechaISO(p.fechaHasta) !== this.sumarDias(fecha, 6) ||
        typeof p.controlVersion !== 'string' || !p.controlVersion) return false;

    const confirmada = !!p.fechaConfirmacion && (p.usuarioConfirma ?? 0) > 0;
    const noConfirmada = p.fechaConfirmacion == null && p.usuarioConfirma == null;
    switch (p.estado) {
      case 'CONFIRMADA': return p.vigente === true && confirmada;
      case 'RECTIFICADA': return p.vigente === false && confirmada;
      case 'BORRADOR':
      case 'ANULADA': return p.vigente === false && noConfirmada;
      default: return false;
    }
  }

  private mismaVersionHistorial(a: PlanillaServicio, b: PlanillaServicio): boolean {
    return a.idPlanillaServicio === b.idPlanillaServicio &&
      a.version === b.version && a.controlVersion === b.controlVersion &&
      a.estado === b.estado && a.vigente === b.vigente;
  }

  // Un resultado nuevo puede demostrar que el editor quedó desactualizado.
  // No reemplazarlo ni borrar sus cambios: solicitar una nueva consulta.
  private comprobarVigenciaEditorHistorial(versiones: PlanillaServicio[]): void {
    if (!this.planilla) return;
    const actual = versiones.find(v => v.idPlanillaServicio === this.planilla!.idPlanillaServicio);
    if (!actual || !this.mismaVersionHistorial(actual, this.planilla)) {
      this.requiereRecargar = true;
    }
  }

  async recargarHistorial(): Promise<void> {
    if (!this.historialAbierto || !this.puedeOficializar || this.ocupado ||
        !this.fechaHistorial || !this.semana ||
        this.fechaISO(this.semana.fechaDesde) !== this.fechaHistorial) return;

    const fecha = this.fechaHistorial;
    this.invalidarHistorial('');
    this.cargandoHistorial = 'LISTADO';
    try {
      const resultado = this.resultadoApi(
        await firstValueFrom(this.wsdl.listarVersiones(fecha))
      );
      if (!this.historialAbierto || this.fechaHistorial !== fecha || !this.puedeOficializar)
        return;

      if (resultado?.code !== '200' || !Array.isArray(resultado.data))
        throw new Error(resultado?.message || 'No fue posible consultar el historial.');

      const versiones = resultado.data as PlanillaServicio[];
      if (versiones.some(p => !this.cabeceraHistorialValida(p, fecha)) ||
          new Set(versiones.map(p => p.idPlanillaServicio)).size !== versiones.length ||
          new Set(versiones.map(p => p.version)).size !== versiones.length ||
          versiones.filter(p => p.vigente).length > 1)
        throw new Error('La API devolvió un historial inconsistente. Actualice antes de consultar.');

      this.historialVersiones = [...versiones].sort((a, b) => b.version - a.version);
      this.comprobarVigenciaEditorHistorial(this.historialVersiones);
    } catch (error: any) {
      this.invalidarHistorial(this.errorApi(error, 'No fue posible consultar el historial.'));
    } finally {
      this.cargandoHistorial = null;
    }
  }

  get historialVigente(): PlanillaServicio | null {
    return this.historialVersiones.find(p => p.estado === 'CONFIRMADA' && p.vigente) || null;
  }

  estadoHistorialTexto(p: PlanillaServicio): string {
    switch (p.estado) {
      case 'CONFIRMADA': return 'VIGENTE';
      case 'RECTIFICADA': return 'RECTIFICADA - NO VIGENTE';
      case 'BORRADOR': return p.planillaAnterior != null
        ? 'BORRADOR DE RECTIFICACIÓN' : 'BORRADOR';
      case 'ANULADA': return 'ANULADA';
      default: return p.estado;
    }
  }

  origenVersionHistorial(p: PlanillaServicio): string {
    if (p.planillaAnterior == null) return 'Versión inicial';
    const anterior = this.historialVersiones.find(v => v.idPlanillaServicio === p.planillaAnterior);
    return anterior ? 'Versión ' + anterior.version : 'Planilla N.º ' + p.planillaAnterior;
  }

  puedeConsultarVersionHistorial(p: PlanillaServicio): boolean {
    return this.historialAbierto && this.puedeOficializar && !this.ocupado &&
      this.historialVersiones.includes(p);
  }

  async consultarVersionHistorial(p: PlanillaServicio): Promise<void> {
    if (!this.puedeConsultarVersionHistorial(p)) return;
    this.limpiarComparacion();
    const fecha = this.fechaHistorial;
    this.detalleHistorial = null;
    this.errorHistorial = '';
    this.cargandoHistorial = 'DETALLE';

    try {
      const resultado = this.resultadoApi(
        await firstValueFrom(this.wsdl.obtenerVersion(p.idPlanillaServicio))
      );
      if (!this.historialAbierto || this.fechaHistorial !== fecha || !this.puedeOficializar)
        return;
      if (resultado?.code !== '200' || !resultado.dato)
        throw new Error(resultado?.message || 'No fue posible consultar la versión.');

      const detalle: PlanillaServicioDetalle = resultado.dato;
      this.validarPlanillaRecibida(detalle, fecha);

      if (!this.cabeceraHistorialValida(detalle.planilla, fecha) ||
          !this.mismaVersionHistorial(p, detalle.planilla)) {
        if (this.planilla?.idPlanillaServicio === p.idPlanillaServicio)
          this.requiereRecargar = true;
        this.invalidarHistorial('La versión cambió desde la consulta del historial. Presione Actualizar historial.');
        return;
      }

      if (detalle.dias.some(d => d.planillaServicio !== p.idPlanillaServicio ||
          d.activo !== true || d.asignaciones.some(a => a.diaServicio !== d.idDiaServicio || a.activo !== true)))
        throw new Error('El detalle recibido no corresponde a la versión solicitada.');

      // Copia de consulta, sin llamar a incorporarBorrador ni a cargarSemana.
      this.detalleHistorial = {
        ...detalle,
        dias: [...detalle.dias].sort((a, b) => this.fechaISO(a.fecha).localeCompare(this.fechaISO(b.fecha))),
      };
    } catch (error: any) {
      if (error?.status === 404 || error?.status === 409) {
        if (this.planilla?.idPlanillaServicio === p.idPlanillaServicio)
          this.requiereRecargar = true;
        this.invalidarHistorial('La versión ya no coincide con el historial consultado. Presione Actualizar historial.');
      } else {
        this.errorHistorial = this.errorApi(error, 'No fue posible consultar la versión.');
      }
    } finally {
      this.cargandoHistorial = null;
    }
  }

  cerrarDetalleHistorial(): void {
    if (!this.ocupado) this.detalleHistorial = null;
  }

  get totalAsignacionesHistorial(): number {
    return this.detalleHistorial?.dias.reduce((total, d) => total + d.asignaciones.length, 0) ?? 0;
  }

  nombreDiaHistorial(fecha: string): string {
    return ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][
      new Date(this.fechaISO(fecha) + 'T00:00:00Z').getUTCDay()] || '';
  }

  horarioHistorial(a: DetalleServicio): string {
    return (this.normalizarHora(a.horaDesde) || 'Inicio a determinar') + ' a ' +
      (this.normalizarHora(a.horaHasta) || 'Fin a determinar') +
      (a.finalizaDiaSiguiente ? ' DÍA SIGUIENTE' : '');
  }

  puedeExportarVersionHistorial(p: PlanillaServicio): boolean {
    // Solo las filas de la consulta actual. No exportar versiones anuladas.
    return this.puedeConsultarVersionHistorial(p) &&
      (p.estado === 'CONFIRMADA' || p.estado === 'RECTIFICADA' || p.estado === 'BORRADOR');
  }

  async descargarVersionHistorial(p: PlanillaServicio, formato: 'pdf' | 'png'): Promise<void> {
    if (!this.puedeExportarVersionHistorial(p)) return;
    await this.descargarVersionGuardada(p, formato, undefined, true);
  }

  // ======================================================
  // ETAPA 19: COMPARACIÓN DE VERSIONES GUARDADAS
  // ======================================================

  get puedeAbrirComparacion(): boolean {
    return this.historialAbierto && this.puedeOficializar && !this.ocupado &&
      this.historialVersiones.length > 1;
  }

  abrirComparacion(): void {
    if (!this.puedeAbrirComparacion) return;
    if (this.comparacionAbierta) {
      this.cerrarComparacion();
      return;
    }
    // Preferir la última versión no anulada con una versión anterior.
    const nueva = this.historialVersiones.find(p => p.estado !== 'ANULADA' &&
      this.historialVersiones.some(a => a.version < p.version)) ||
      this.historialVersiones[0];
    const base = this.historialVersiones.find(p => p.idPlanillaServicio === nueva.planillaAnterior &&
      p.version < nueva.version) ||
      this.historialVersiones.find(p => p.version < nueva.version && p.estado !== 'ANULADA') ||
      this.historialVersiones.find(p => p.version < nueva.version);

    this.detalleHistorial = null;
    this.comparacionAbierta = true;
    this.idBaseComparacion = base?.idPlanillaServicio ?? null;
    this.idNuevaComparacion = nueva.idPlanillaServicio;
    this.limpiarResultadoComparacion();
  }

  origenComparacion(p: PlanillaServicio): PlanillaServicio | undefined {
    return this.historialVersiones.find(v => v.idPlanillaServicio === p.planillaAnterior &&
      v.version < p.version);
  }

  async compararConOrigen(p: PlanillaServicio): Promise<void> {
    if (!this.puedeConsultarVersionHistorial(p)) return;
    const base = this.origenComparacion(p);
    if (!base) return;
    this.detalleHistorial = null;
    this.comparacionAbierta = true;
    this.idBaseComparacion = base.idPlanillaServicio;
    this.idNuevaComparacion = p.idPlanillaServicio;
    this.limpiarResultadoComparacion();
    await this.compararVersiones();
  }

  limpiarResultadoComparacion(): void {
    this.comparacionResultado = null;
    this.errorComparacion = '';
  }

  private limpiarComparacion(): void {
    this.comparacionAbierta = false;
    this.idBaseComparacion = null;
    this.idNuevaComparacion = null;
    this.limpiarResultadoComparacion();
  }

  cerrarComparacion(): void {
    if (!this.ocupado) this.limpiarComparacion();
  }

  get baseComparacion(): PlanillaServicio | undefined {
    return this.historialVersiones.find(p => p.idPlanillaServicio === this.idBaseComparacion);
  }

  get nuevaComparacion(): PlanillaServicio | undefined {
    return this.historialVersiones.find(p => p.idPlanillaServicio === this.idNuevaComparacion);
  }

  get puedeCompararVersiones(): boolean {
    const a = this.baseComparacion;
    const b = this.nuevaComparacion;
    return this.puedeAbrirComparacion && this.comparacionAbierta &&
      !!a && !!b && a.version < b.version;
  }

  private async obtenerDetalleComparacion(p: PlanillaServicio, fecha: string): Promise<PlanillaServicioDetalle> {
    const respuesta = this.resultadoApi(await firstValueFrom(this.wsdl.obtenerVersion(p.idPlanillaServicio)));
    if (respuesta?.code === '404' || respuesta?.code === '409')
      throw { status: Number(respuesta.code), message: 'La versión ya no coincide con el historial.' };
    if (respuesta?.code !== '200' || !respuesta.dato)
      throw new Error(respuesta?.message || 'No fue posible consultar la versión ' + p.version + '.');
    const d: PlanillaServicioDetalle = respuesta.dato;
    this.validarPlanillaRecibida(d, fecha);
    if (!this.cabeceraHistorialValida(d.planilla, fecha) || !this.mismaVersionHistorial(p, d.planilla))
      throw { status: 409, message: 'La versión ' + p.version + ' cambió desde la consulta.' };
    if (d.dias.some(dia => dia.planillaServicio !== p.idPlanillaServicio || dia.activo !== true ||
        dia.asignaciones.some(a => !a || a.activo !== true || a.diaServicio !== dia.idDiaServicio)))
      throw new Error('El detalle de la versión ' + p.version + ' no corresponde a la planilla solicitada.');
    return d;
  }

  async compararVersiones(): Promise<void> {
    if (!this.puedeCompararVersiones) return;
    const base = this.baseComparacion!;
    const nueva = this.nuevaComparacion!;
    const fecha = this.fechaHistorial;
    this.limpiarResultadoComparacion();
    this.cargandoHistorial = 'COMPARACION';
    try {
      const [a, b] = await Promise.all([
        this.obtenerDetalleComparacion(base, fecha),
        this.obtenerDetalleComparacion(nueva, fecha),
      ]);
      if (!this.historialAbierto || !this.comparacionAbierta || !this.puedeOficializar ||
          this.fechaHistorial !== fecha || this.baseComparacion !== base || this.nuevaComparacion !== nueva)
        return;

      // Revalidar las cabeceras al final: especialmente importante al
      // comparar un borrador que otra sesión podría modificar.
      const respuesta = this.resultadoApi(await firstValueFrom(this.wsdl.listarVersiones(fecha)));
      if (respuesta?.code === '404' || respuesta?.code === '409')
        throw { status: Number(respuesta.code) };
      if (respuesta?.code !== '200' || !Array.isArray(respuesta.data))
        throw new Error(respuesta?.message || 'No se pudo revalidar el historial.');
      const versiones = respuesta.data as PlanillaServicio[];
      if (versiones.some(p => !this.cabeceraHistorialValida(p, fecha)) ||
          new Set(versiones.map(p => p.idPlanillaServicio)).size !== versiones.length ||
          new Set(versiones.map(p => p.version)).size !== versiones.length ||
          versiones.filter(p => p.vigente).length > 1)
        throw new Error('El historial recibido es inconsistente. Actualice y vuelva a comparar.');

      this.comprobarVigenciaEditorHistorial(versiones);
      const coinciden = this.historialVersiones.length === versiones.length &&
        this.historialVersiones.every(p => versiones.some(v => this.mismaVersionHistorial(p, v)));
      if (!coinciden) throw { status: 409 };

      if (!this.historialAbierto || !this.comparacionAbierta || !this.puedeOficializar ||
          this.fechaHistorial !== fecha || this.baseComparacion !== base || this.nuevaComparacion !== nueva)
        return;
      this.comparacionResultado = compararPlanillasGuardadas(a, b);
    } catch (error: any) {
      if (error?.status === 404 || error?.status === 409) {
        if (this.planilla?.idPlanillaServicio === base.idPlanillaServicio ||
            this.planilla?.idPlanillaServicio === nueva.idPlanillaServicio)
          this.requiereRecargar = true;
        this.invalidarHistorial('El historial cambió durante la comparación. Presione Actualizar historial.');
      } else {
        this.errorComparacion = this.errorApi(error, 'No fue posible comparar las versiones.');
      }
    } finally {
      this.cargandoHistorial = null;
    }
  }

  get puedeDescargarDiasComparacion(): boolean {
    const p = this.nuevaComparacion;
    const base = this.baseComparacion;
    const r = this.comparacionResultado;
    return this.comparacionAbierta && !!p && !!base && !!r && r.dias.length > 0 &&
      this.mismaVersionHistorial(base, r.base) &&
      this.mismaVersionHistorial(p, r.nueva) &&
      this.puedeExportarVersionHistorial(p);
  }

  async descargarDiasComparacion(): Promise<void> {
    if (!this.puedeDescargarDiasComparacion) return;
    const p = this.nuevaComparacion!;
    const fechas = this.comparacionResultado!.dias.map(d => d.fecha).sort();
    // El PNG es un extracto de la versión nueva, no un informe de diferencias.
    await this.descargarVersionGuardada(p, 'png', fechas, true);
  }

  // ======================================================
  // EXPORTACION INSTITUCIONAL: PDF / PNG
  // ======================================================

  get puedeExportarPlanilla(): boolean {
    const p = this.planilla;

    if (!p || !p.controlVersion || p.idPlanillaServicio <= 0 ||
        this.ocupado || this.historialAbierto || this.requiereRecargar || this.cambiosPendientes ||
        !['DEVELOPER', 'MANAGER', 'ADMINISTRADOR'].includes(this.rol)) {
      return false;
    }

    if (p.estado === 'CONFIRMADA' && p.vigente && p.fechaConfirmacion)
      return true;

    if (p.estado === 'RECTIFICADA' && !p.vigente && p.fechaConfirmacion)
      return this.puedeOficializar;

    if (p.estado === 'BORRADOR' && !p.vigente && !p.fechaConfirmacion)
      return !this.esRectificacion || this.puedeOficializar;

    return false;
  }

  // Seleccionar días es una operación de consulta, no una edición.
  // Vincular la selección a la versión exacta para no mezclar semanas.
  private get claveExportacionActual(): string | null {
    const p = this.planilla;
    return p && p.controlVersion
      ? p.idPlanillaServicio + ':' + p.controlVersion
      : null;
  }

  get seleccionExportacionVisible(): boolean {
    return this.claveSeleccionExportacion !== null &&
      this.claveSeleccionExportacion === this.claveExportacionActual;
  }

  get puedeDescargarDias(): boolean {
    return this.puedeExportarPlanilla && this.seleccionExportacionVisible &&
      this.diasExportacion.length >= 1 && this.diasExportacion.length <= 7 &&
      new Set(this.diasExportacion).size === this.diasExportacion.length &&
      this.diasExportacion.every(f => this.dias.some(d => this.fechaISO(d.fecha) === f));
  }

  alternarSeleccionExportacion(): void {
    if (this.seleccionExportacionVisible) {
      this.cerrarSeleccionExportacion();
      return;
    }

    if (!this.puedeExportarPlanilla) return;

    this.claveSeleccionExportacion = this.claveExportacionActual;
    this.diasExportacion = [];
  }

  cerrarSeleccionExportacion(): void {
    this.claveSeleccionExportacion = null;
    this.diasExportacion = [];
  }

  diaSeleccionadoExportacion(fecha: string): boolean {
    return this.diasExportacion.includes(this.fechaISO(fecha));
  }

  alternarDiaExportacion(fecha: string): void {
    if (!this.puedeExportarPlanilla || !this.seleccionExportacionVisible) return;
    const f = this.fechaISO(fecha);
    if (!this.dias.some(d => this.fechaISO(d.fecha) === f)) return;

    this.diasExportacion = this.diaSeleccionadoExportacion(f)
      ? this.diasExportacion.filter(d => d !== f)
      : [...this.diasExportacion, f].sort();
  }

  seleccionarTodosDiasExportacion(): void {
    if (!this.puedeExportarPlanilla || !this.seleccionExportacionVisible) return;
    this.diasExportacion = [...new Set(this.dias.map(d => this.fechaISO(d.fecha)))].sort();
  }

  limpiarDiasExportacion(): void {
    if (!this.puedeExportarPlanilla || !this.seleccionExportacionVisible) return;
    this.diasExportacion = [];
  }

  async descargarDiasSeleccionados(): Promise<void> {
    if (!this.puedeDescargarDias) return;
    await this.descargarArchivoPlanilla('png', [...this.diasExportacion].sort());
  }

  async descargarPlanilla(formato: 'pdf' | 'png'): Promise<void> {
    await this.descargarArchivoPlanilla(formato);
  }

  private async descargarArchivoPlanilla(
    formato: 'pdf' | 'png', fechas?: string[]
  ): Promise<void> {
    if (!this.puedeExportarPlanilla || !this.planilla) return;

    await this.descargarVersionGuardada(this.planilla, formato, fechas, false);
  }

  private async descargarVersionGuardada(
    p: PlanillaServicio, formato: 'pdf' | 'png', fechas: string[] | undefined,
    desdeHistorial: boolean
  ): Promise<void> {
    this.exportandoPlanilla = formato;

    try {
      // No enviar la planilla editable. El servidor recupera la versión
      // exacta almacenada utilizando ID y ROWVERSION.
      const archivo = await firstValueFrom(fechas
        ? this.wsdl.exportarDiasPlanilla(p.idPlanillaServicio, p.controlVersion, fechas)
        : this.wsdl.exportarPlanilla(p.idPlanillaServicio, p.controlVersion, formato)
      );

      if (!(archivo instanceof Blob) || archivo.size === 0)
        throw new Error('El servidor devolvió un archivo vacío o inválido.');

      const mime = archivo.type.toLowerCase().split(';')[0];
      let extension: string;

      if (formato === 'pdf' && mime === 'application/pdf') {
        extension = 'pdf';
      } else if (formato === 'png' && mime === 'image/png') {
        extension = 'png';
      } else {
        throw new Error('El servidor no devolvió un archivo del formato solicitado.');
      }

      // La navegación y la edición permanecen bloqueadas durante la descarga.
      // Esta comprobación adicional evita asociar una respuesta a otra versión.
      const sigueSeleccionada = desdeHistorial
        ? this.historialAbierto && this.puedeOficializar &&
          this.historialVersiones.includes(p)
        : this.planilla?.idPlanillaServicio === p.idPlanillaServicio &&
          this.planilla?.controlVersion === p.controlVersion;

      if (!sigueSeleccionada)
        throw new Error('Cambió la versión consultada. Vuelva a solicitar el archivo.');

      const sufijo = p.estado === 'BORRADOR' ? '_BORRADOR'
        : p.estado === 'RECTIFICADA' ? '_NO_VIGENTE' : '';

      const nombre = fechas
        ? 'Servicios_DTI_EXTRACTO_' +
          this.fechaISO(p.fechaDesde).replace(/-/g, '') + '_v' + p.version + '_' +
          fechas.map(f => f.replace(/-/g, '')).join('_') + sufijo + '.png'
        : 'Servicios_DTI_' +
        this.fechaISO(p.fechaDesde).replace(/-/g, '') + '_al_' +
        this.fechaISO(p.fechaHasta).replace(/-/g, '') +
        '_v' + p.version + sufijo + '.' + extension;

      this.iniciarDescargaPlanilla(archivo, nombre);

    } catch (error: any) {
      let mensaje = this.errorApi(error, 'No fue posible descargar la planilla.');

      // HttpClient recibe también los errores JSON como Blob cuando
      // se solicita una respuesta binaria.
      if (error?.error instanceof Blob) {
        try {
          const respuesta = JSON.parse(await error.error.text());
          if (typeof respuesta?.message === 'string' && respuesta.message.trim())
            mensaje = respuesta.message;
        } catch { /* Se conserva el mensaje general. */ }
      }

      if (error?.status === 409 || (desdeHistorial && error?.status === 404)) {
        if (!desdeHistorial || this.planilla?.idPlanillaServicio === p.idPlanillaServicio)
          this.requiereRecargar = true;
        if (desdeHistorial)
          this.invalidarHistorial('La versión cambió. Presione Actualizar historial.');
        else
          this.cerrarSeleccionExportacion();
      }

      await Swal.fire({
        title: 'No se pudo descargar',
        text: mensaje,
        icon: 'warning',
        confirmButtonText: 'Aceptar',
      });
    } finally {
      this.exportandoPlanilla = null;
    }
  }

  private iniciarDescargaPlanilla(archivo: Blob, nombre: string): void {
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement('a');

    try {
      enlace.href = url;
      enlace.download = nombre;
      enlace.style.display = 'none';
      document.body.appendChild(enlace);
      enlace.click();
    } finally {
      enlace.remove();

      // No revocar inmediatamente: permitir que el navegador
      // inicie la descarga, incluso en navegadores móviles.
      setTimeout(() => URL.revokeObjectURL(url), 15000);
    }
  }

  async guardarBorrador(): Promise<void> {
    if (!this.puedeGuardarBorrador) return;

    const problemas = this.problemasBorrador;
    if (problemas.length) {
      await Swal.fire({
        title: 'Revise las asignaciones',
        text: problemas.slice(0, 6).join('\n') +
          (problemas.length > 6 ? '\nHay ' + (problemas.length - 6) + ' observaciones adicionales.' : '') +
          '\nCorrija los horarios o quite y vuelva a asignar el personal afectado.',
        icon: 'warning',
      });
      return;
    }

    const solicitud = this.armarSolicitud();
    const rectificando = this.esRectificacion;
    const motivo = this.motivoRectificacion.trim();
    const origen = this.origenRectificacion?.planilla;
    this.guardando = true;
    try {
      if (this.planilla && !this.cambiosPendientes && !this.cambiosContexto.length) {
        const actualizar = await Swal.fire({
          title: '¿Actualizar borrador?',
          text: rectificando
            ? 'Se validarán los días modificados. Los días iguales a la versión oficial conservarán sus datos históricos.'
            : 'Se volverán a validar las asignaciones y se actualizarán los datos institucionales vigentes. La planilla seguirá en borrador.',
          icon: 'question',
          showCancelButton: true,
          confirmButtonText: 'Actualizar borrador',
          cancelButtonText: 'Cancelar',
        });
        if (!actualizar.isConfirmed) return;
      }

      if (this.cambiosContexto.length) {
        const confirmacion = await Swal.fire({
          title: '¿Guardar con la configuración actualizada?',
          text: 'Se modificaron condiciones de rotación o calendario desde el borrador anterior. Confirme que revisó las asignaciones.',
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: 'Guardar borrador',
          cancelButtonText: 'Cancelar',
        });
        if (!confirmacion.isConfirmed) return;
      }

      const resultado = this.resultadoApi(
        await firstValueFrom(rectificando
          ? this.wsdl.guardarRectificacion({
              ...solicitud,
              idPlanillaServicio: solicitud.idPlanillaServicio!,
              controlVersion: solicitud.controlVersion!,
              motivoRectificacion: motivo,
            } as GuardarRectificacionServicio)
          : this.wsdl.guardarBorrador(solicitud))
      );
      if (resultado?.code !== '200' && resultado?.code !== '201')
        throw new Error(resultado?.message || 'No fue posible guardar el borrador.');

      // No reutilizar el ROWVERSION anterior si la respuesta es incompleta.
      this.validarPlanillaRecibida(resultado.dato, solicitud.fechaDesde);
      const guardada = resultado.dato as PlanillaServicioDetalle;
      if (rectificando) {
        this.validarVinculoRectificacion(guardada, origen!);
        if (guardada.planilla.version !== this.planilla?.version ||
            guardada.planilla.controlVersion === solicitud.controlVersion ||
            guardada.planilla.motivoRectificacion?.trim() !== motivo)
          throw new Error('No se pudo comprobar el guardado de la rectificación.');
      } else if (guardada.planilla.version !== 1 || guardada.planilla.planillaAnterior != null) {
        throw new Error('La respuesta no corresponde a un borrador inicial.');
      }
      if (guardada.planilla.estado !== 'BORRADOR' ||
          (solicitud.idPlanillaServicio != null &&
           guardada.planilla.idPlanillaServicio !== solicitud.idPlanillaServicio)) {
        throw new Error('La respuesta del guardado no corresponde al borrador solicitado.');
      }

      const fechaSeleccionada = this.diaSeleccionado?.fecha;
      // Actualizar los datos persistidos, manteniendo la información
      // de disponibilidad de la semana que el usuario estaba editando.
      this.dias = this.dias.map(d => {
        const guardado = guardada.dias.find(g => this.fechaISO(g.fecha) === this.fechaISO(d.fecha))!;
        return {
          ...d,
          ...guardado,
          fecha: this.fechaISO(guardado.fecha),
          tipoDiaOriginal: guardado.tipoDia,
          modalidadMananaOriginal: guardado.modalidadManana,
          modalidadTardeOriginal: guardado.modalidadTarde,
          asignaciones: guardado.asignaciones.map(a => this.asignacionRecibida(a)),
        };
      });
      this.planilla = guardada.planilla;
      if (rectificando) {
        this.rectificacionPendiente = guardada.planilla;
        this.motivoRectificacion = guardada.planilla.motivoRectificacion ?? '';
      }
      this.observacionesPlanilla = guardada.planilla.observaciones ?? '';
      this.advertenciasServidor = guardada.advertencias || [];
      this.cambiosContexto = [];
      this.requiereRecargar = false;
      this.huellaGuardada = this.huellaSolicitud(this.solicitudGuardada(guardada));
      this.diaSeleccionado = this.dias.find(d =>
        this.fechaISO(d.fecha) === this.fechaISO(fechaSeleccionada || '')) || this.dias[0] || null;
      this.limpiarFormulario();
      this.reiniciarAsignacionMultiple();

      await Swal.fire(
        rectificando ? 'Rectificación guardada' : 'Borrador guardado',
        (rectificando ? 'El borrador se guardó. La versión anterior continúa vigente.' :
          'La planilla se guardó correctamente.') +
          (this.advertenciasServidor.length ? ' Revise las advertencias de validación.' : ''),
        'success'
      );
    } catch (error: any) {
      // Ante un error de red o una respuesta inesperada, el servidor
      // podría haber guardado. Evitar repetir sin recuperar el resultado.
      const incierto = error?.status === 0 || error?.status >= 500 ||
        typeof error?.status !== 'number';
      this.requiereRecargar = incierto || error?.status === 409;
      await Swal.fire({
        title: error?.status === 409 ? 'Conflicto de guardado' : 'No se pudo completar el guardado',
        text: this.errorApi(error, 'No fue posible guardar el borrador.') +
          (this.requiereRecargar ? ' Consulte nuevamente la semana para verificar el resultado.' : '') +
          ' Los cambios de la pantalla se conservan.',
        icon: error?.status === 409 ? 'warning' : 'error',
      });
    } finally {
      this.guardando = false;
    }
  }

  // ======================================================
  // CONFIRMACION OFICIAL DE PLANILLA SEMANAL
  // ======================================================

  async confirmarPlanilla(): Promise<void> {
    if (!this.puedeConfirmarPlanilla || !this.planilla) return;

    const borrador = this.planilla;
    const rectificando = this.esRectificacion;
    const solicitud: PrevisualizarConfirmacionServicio = {
      idPlanillaServicio: borrador.idPlanillaServicio,
      controlVersion: borrador.controlVersion,
    };
    const fecha = this.fechaISO(borrador.fechaDesde);
    let envioDefinitivo = false;

    // Bloquear la edición durante toda la operación, incluida la
    // lectura de advertencias. La misma versión se usa en ambos pasos.
    this.faseConfirmacion = 'VALIDANDO';
    try {
      const resultado = this.resultadoApi(
        await firstValueFrom(this.wsdl.previsualizarConfirmacion(solicitud))
      );
      if (resultado?.code !== '200' || !resultado.dato)
        throw new Error(resultado?.message || 'No fue posible validar la confirmación.');

      const validacion = resultado.dato as ResultadoConfirmacionServicio;
      this.validarRespuestaConfirmacion(validacion, borrador);
      this.advertenciasServidor = [...validacion.advertencias];

      this.faseConfirmacion = 'REVISION';
      const acepta = await this.revisarConfirmacion(validacion);
      if (!acepta) return;

      // Defensa adicional ante cambios locales durante el diálogo.
      if (this.planilla !== borrador || this.cambiosPendientes ||
          this.cambiosContexto.length || this.requiereRecargar ||
          !this.puedeOficializar) {
        throw new Error('La planilla cambió. Vuelva a realizar la validación.');
      }

      const confirmacion: ConfirmarPlanillaServicio = {
        ...solicitud,
        tokenPrevisualizacion: validacion.tokenPrevisualizacion,
        aceptaAdvertencias: validacion.advertencias.length > 0,
      };

      this.faseConfirmacion = 'CONFIRMANDO';
      envioDefinitivo = true;
      const respuesta = this.resultadoApi(
        await firstValueFrom(this.wsdl.confirmar(confirmacion))
      );
      if (respuesta?.code !== '200' || !respuesta.dato)
        throw new Error(respuesta?.message || 'No se recibió el resultado de la confirmación.');

      const confirmada = respuesta.dato as PlanillaServicioDetalle;
      this.validarPlanillaRecibida(confirmada, fecha);
      const p = confirmada.planilla;
      if (p.idPlanillaServicio !== borrador.idPlanillaServicio ||
          p.version !== borrador.version ||
          p.planillaAnterior !== borrador.planillaAnterior ||
          p.motivoRectificacion !== borrador.motivoRectificacion ||
          p.estado !== 'CONFIRMADA' ||
          !p.vigente || !p.activo || !p.fechaConfirmacion ||
          !(Number(p.usuarioConfirma) > 0) ||
          typeof p.controlVersion !== 'string' || !p.controlVersion ||
          p.controlVersion === borrador.controlVersion ||
          this.huellaSolicitud(this.solicitudGuardada(confirmada)) !== this.huellaGuardada) {
        throw new Error('No se pudo comprobar que la respuesta corresponda al borrador confirmado.');
      }

      // Usar exclusivamente la instantánea institucional de la API.
      // No volver a incorporar grupos, licencias ni horarios actuales.
      const fechaSeleccionada = this.diaSeleccionado?.fecha;
      const dias = this.diasHistoricos(confirmada);
      const semana = this.semanaHistorica(confirmada, dias);
      this.semana = semana;
      this.dias = dias;
      this.planilla = p;
      this.planillaVigente = p;
      this.rectificacionPendiente = null;
      this.origenRectificacion = null;
      this.diasConfiguracionActual = [];
      this.motivoRectificacion = p.motivoRectificacion ?? '';
      this.avisoRectificacion = '';
      this.fechaDesde = fecha;
      this.observacionesPlanilla = p.observaciones ?? '';
      this.advertenciasServidor = Array.isArray(confirmada.advertencias)
        ? confirmada.advertencias : [...validacion.advertencias];
      this.cambiosContexto = [];
      this.contextoNoDisponible = false;
      this.avisoContexto = '';
      this.requiereRecargar = false;
      this.huellaGuardada = this.huellaSolicitud(this.solicitudGuardada(confirmada));
      this.diaSeleccionado = dias.find(d =>
        this.fechaISO(d.fecha) === this.fechaISO(fechaSeleccionada || '')) || dias[0] || null;
      this.limpiarFormulario();
      this.reiniciarAsignacionMultiple();

      this.faseConfirmacion = 'REVISION';
      await Swal.fire({
        title: rectificando ? 'Rectificación confirmada' : 'Planilla confirmada',
        text: rectificando
          ? 'La nueva versión es la planilla oficial vigente. La anterior quedó conservada en el historial.'
          : 'La planilla semanal quedó confirmada oficialmente. Para realizar cambios posteriores será necesario rectificarla.',
        icon: 'success',
        confirmButtonText: 'Aceptar',
      });
    } catch (error: any) {
      // El POST definitivo puede haberse ejecutado aunque se pierda
      // la respuesta. No repetir ni permitir nuevas ediciones a ciegas.
      const conflicto = error?.status === 409;
      const incierto = envioDefinitivo &&
        (error?.status === 0 || error?.status >= 500 ||
          typeof error?.status !== 'number');
      this.requiereRecargar = conflicto || incierto;
      this.faseConfirmacion = 'REVISION';
      await Swal.fire({
        title: error?.status === 403 ? 'Operación no autorizada' :
          conflicto ? 'La planilla requiere revisión' :
          incierto ? 'Resultado de confirmación no verificado' : 'No se pudo confirmar',
        text: this.errorApi(error, 'No fue posible confirmar la planilla.') +
          (this.requiereRecargar
            ? ' Consulte nuevamente la semana. Si sigue en borrador, revise o actualice sus datos antes de volver a confirmar.'
            : ' La pantalla conserva el borrador.'),
        icon: conflicto || incierto ? 'warning' : 'error',
      });
    } finally {
      this.faseConfirmacion = null;
    }
  }

  private validarRespuestaConfirmacion(
    datos: ResultadoConfirmacionServicio, borrador: PlanillaServicio
  ): void {
    if (!datos || datos.idPlanillaServicio !== borrador.idPlanillaServicio ||
        datos.controlVersion !== borrador.controlVersion ||
        datos.version !== borrador.version ||
        this.fechaISO(datos.fechaDesde) !== this.fechaISO(borrador.fechaDesde) ||
        this.fechaISO(datos.fechaHasta) !== this.fechaISO(borrador.fechaHasta) ||
        datos.totalAsignaciones !== this.totalAsignaciones ||
        datos.totalAsignaciones < 1 ||
        typeof datos.tokenPrevisualizacion !== 'string' ||
        !/^[0-9a-f]{64}$/i.test(datos.tokenPrevisualizacion) ||
        !Array.isArray(datos.advertencias) ||
        datos.advertencias.some(a => typeof a !== 'string')) {
      throw new Error('La validación recibida no corresponde a la planilla guardada.');
    }
  }

  private async revisarConfirmacion(datos: ResultadoConfirmacionServicio): Promise<boolean> {
    // Construir nodos de texto: los mensajes de la API nunca se
    // interpretan como código HTML en SweetAlert2.
    const contenido = document.createElement('div');
    contenido.className = 'text-start';

    const resumen = document.createElement('p');
    resumen.textContent =
      'Semana: ' + this.fechaTexto(datos.fechaDesde) + ' al ' +
      this.fechaTexto(datos.fechaHasta) + ' · Versión ' + datos.version +
      ' · ' + datos.totalAsignaciones + ' asignaciones.';
    contenido.appendChild(resumen);

    if (datos.advertencias.length) {
      const titulo = document.createElement('strong');
      titulo.className = 'text-warning';
      titulo.textContent = 'Advertencias (' + datos.advertencias.length + ')';
      contenido.appendChild(titulo);
      const lista = document.createElement('ul');
      lista.className = 'mt-2 mb-3 ps-3';
      lista.style.maxHeight = '240px';
      lista.style.overflowY = 'auto';
      for (const aviso of datos.advertencias) {
        const item = document.createElement('li');
        item.className = 'mb-2';
        item.textContent = aviso;
        lista.appendChild(item);
      }
      contenido.appendChild(lista);
    }

    const nota = document.createElement('p');
    nota.className = 'small mb-0';
    nota.textContent = this.esRectificacion
      ? 'Al confirmar, esta versión reemplazará a la planilla oficial vigente. La versión anterior permanecerá en el historial.'
      : 'Al confirmar, la planilla quedará protegida contra modificaciones directas.';
    contenido.appendChild(nota);

    const opciones = {
      title: this.esRectificacion ? '¿Confirmar rectificación?' : '¿Confirmar planilla semanal?',
      html: contenido,
      showCancelButton: true,
      confirmButtonText: this.esRectificacion ? 'Confirmar rectificación' : 'Confirmar planilla',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#0d47a1',
      focusCancel: true,
      allowOutsideClick: false,
      allowEscapeKey: true,
      width: 640,
    };

    if (datos.advertencias.length) {
      const resultado = await Swal.fire({
        ...opciones,
        icon: 'warning',
        input: 'checkbox',
        inputValue: 0,
        inputPlaceholder: 'He revisado y acepto todas las advertencias.',
        inputValidator: valor => Number(valor) !== 1
          ? 'Debe aceptar las advertencias para confirmar.' : undefined,
      });
      return resultado.isConfirmed && Number(resultado.value) === 1;
    }

    const resultado = await Swal.fire({ ...opciones, icon: 'question' });
    return resultado.isConfirmed;
  }

  async cambiarSemana(cantidad: number): Promise<void> {
    if (this.ocupado) return;
    if (!(await this.confirmarCambiosPendientes())) return;
    const base = this.semana ? this.fechaISO(this.semana.fechaDesde) : this.fechaDesde;
    const fecha = this.sumarDias(base, cantidad * 7);
    if (fecha && this.esLunes(fecha)) await this.cargarSemana(fecha);
  }

  seleccionarDia(dia: DiaServicioPorHorario): void {
    if (this.ocupado || this.historialAbierto) return;
    this.diaSeleccionado = dia;
    this.limpiarFormulario();
  }

  // ======================================================
  // CLASIFICACION DEL DIA
  // ======================================================
  modalidadHorario(dia: DiaServicioPorHorario, turno: Turno): ModalidadHorario {
    return turno === 'MANANA' ? dia.modalidadManana : dia.modalidadTarde;
  }

  textoModalidad(modalidad: ModalidadHorario): string {
    switch (modalidad) {
      case 'TURNO': return 'Turno de grupo';
      case 'INHABIL': return 'Inhábil';
      default: return 'Jornada habitual';
    }
  }

  tieneGrupoVigente(dia: DiaServicioPorHorario): boolean {
    return !dia.turnoAnulado && !!dia.rotacionTurno && !!dia.grupoTurno;
  }

  opcionesModalidad(dia: DiaServicioPorHorario, turno: Turno): ModalidadHorario[] {
    // Los turnos se designan en Rotación de turnos. Aquí no se elige el grupo.
    if (this.tieneGrupoVigente(dia)) return ['LABORABLE', 'TURNO'];
    if (!dia.turnoAnulado && dia.esFeriado && !dia.esFinDeSemana &&
        !dia.generaTurno && !dia.rotacionTurno) return ['LABORABLE', 'INHABIL'];
    return [this.modalidadHorario(dia, turno)];
  }

  cambiarModalidadHorario(turno: Turno, nueva: string): void {
    const dia = this.diaSeleccionado;
    if (!dia || !this.puedeEditarDia(dia)) return;
    const modalidad = nueva as ModalidadHorario;
    if (!this.opcionesModalidad(dia, turno).includes(modalidad) ||
        this.modalidadHorario(dia, turno) === modalidad) return;

    if (dia.asignaciones.some(a => a.tipoServicio !== 'ESPECIAL' && a.turno === turno)) {
      Swal.fire('Atención', 'Quite las asignaciones de ese horario antes de cambiar su modalidad.', 'warning');
      return;
    }

    // No cancelar una rotación vigente desde Servicios DTI.
    const otra = this.modalidadHorario(dia, turno === 'MANANA' ? 'TARDE' : 'MANANA');
    if (this.tieneGrupoVigente(dia) && otra !== 'TURNO' && modalidad !== 'TURNO') {
      Swal.fire('Atención',
        'Debe mantenerse al menos un horario de turno de grupo. Para anular toda la rotación utilice Rotación de turnos.',
        'warning');
      return;
    }

    if (turno === 'MANANA') dia.modalidadManana = modalidad;
    else dia.modalidadTarde = modalidad;

    // Mantener el tipo de día compatible con los modelos anteriores.
    // Las modalidades independientes son la fuente de decisión para asignar.
    dia.tipoDia = this.tieneHorarioTurno(dia) ? 'TURNO' :
      (dia.modalidadManana === 'LABORABLE' || dia.modalidadTarde === 'LABORABLE')
        ? 'LABORABLE' : 'INHABIL';

    if (!this.esDiaLaborable(dia)) this.seleccionarDiaMultiple(dia.fecha, false);
    this.limpiarFormulario();
  }

  tieneHorarioTurno(dia: DiaServicioPorHorario): boolean {
    return dia.modalidadManana === 'TURNO' || dia.modalidadTarde === 'TURNO';
  }

  esDiaMixto(dia: DiaServicioPorHorario): boolean {
    return dia.modalidadManana !== dia.modalidadTarde;
  }

  etiquetaTipoDia(dia: DiaServicioPorHorario): string {
    return this.esDiaMixto(dia) ? 'MIXTO' : dia.modalidadManana;
  }

  puedeAsignarHorario(dia: DiaServicioPorHorario | null, turno: Turno): boolean {
    if (!dia) return false;
    const modalidad = this.modalidadHorario(dia, turno);
    // Inhábil es una condición de calendario, no una prohibición
    // de asignar personal por directiva.
    return modalidad === 'LABORABLE' ||
      modalidad === 'INHABIL' ||
      (modalidad === 'TURNO' && this.tieneGrupoVigente(dia));
  }

  mostrarPanelHorario(dia: DiaServicioPorHorario, turno: Turno): boolean {
    return this.puedeAsignarHorario(dia, turno) ||
      dia.asignaciones.some(a => a.turno === turno);
  }

  puedeAsignarServicioRegular(dia: DiaServicioPorHorario | null): boolean {
    return this.puedeAsignarHorario(dia, 'MANANA') || this.puedeAsignarHorario(dia, 'TARDE');
  }

  esDiaLaborable(dia: DiaServicioPorHorario, turno: Turno = this.turnoMultiple): boolean {
    return this.modalidadHorario(dia, turno) === 'LABORABLE';
  }

  // La asignación múltiple admite inhábiles seleccionados expresamente;
  // "Todos los habituales" sigue excluyéndolos.
  puedeAsignarMultiple(dia: DiaServicioPorHorario): boolean {
    const modalidad = this.modalidadHorario(dia, this.turnoMultiple);
    return !this.requiereActualizarDia(dia) &&
      (modalidad === 'LABORABLE' || modalidad === 'INHABIL');
  }

  cambiarTurnoMultiple(turno: Turno): void {
    if (!this.puedeEditar) return;
    this.turnoMultiple = turno;
    this.diasMultiple = this.diasMultiple.filter(fecha =>
      this.diasLaborablesMultiple.some(d => this.fechaISO(d.fecha) === fecha));
  }

  advertenciasDia(dia: DiaServicioPorHorario): string[] {
    if (this.soloLectura) return dia.advertencias || [];
    const advertencias = [...(dia.advertencias || [])];
    const visibles = dia.turnoAnulado
      ? advertencias.filter(mensaje =>
          mensaje !== 'La rotación de este día se encuentra anulada.')
      : advertencias;

    // Mostrar siempre los avisos de posibles cruces mientras existan
    // asignaciones con horarios indeterminados en la semana.
    for (const a of dia.asignaciones) {
      for (const problema of this.problemasAsignacion(dia, a))
        visibles.push(a.apellidoPersonal + ', ' + a.nombrePersonal + ': ' + problema);
      const revision = this.evaluarHorario(
        dia, a.personal, a.horaDesde, a.horaHasta,
        a.finalizaDiaSiguiente === true, a.turno as Turno | null, a);
      if (revision.avisos.length) {
        visibles.push(a.apellidoPersonal + ', ' + a.nombrePersonal + ': ' + revision.avisos.join(' '));
      }
    }
    if (dia.asignaciones.some(a => a.finalizaDiaSiguiente) &&
        !this.dias.some(d => this.fechaISO(d.fecha) === this.sumarDias(dia.fecha, 1))) {
      visibles.push('Hay servicios que continúan fuera de la semana visible. Verifique horarios y licencias de la semana siguiente.');
    }

    return visibles;
  }

  // ======================================================
  // DISPONIBILIDAD Y REEMPLAZOS
  // ======================================================
  get personalDisponible(): PersonalSemanaServicio[] {
    const dia = this.diaSeleccionado;
    if (!dia || !this.semana) return [];

    return this.semana.personal
      .filter(p =>
        dia.personalDisponible.includes(p.idPersonal) &&
        !dia.personalConLicencia.includes(p.idPersonal)
      )
      .sort((a, b) => compararPersonalServicio(
        datosPersonalSemanaOrden(a), datosPersonalSemanaOrden(b), dia.integrantesGrupo
      ));
  }

  esIntegranteGrupo(idPersonal: number): boolean {
    const dia = this.diaSeleccionado;
    return !!dia && !dia.turnoAnulado &&
      dia.integrantesGrupo.includes(idPersonal);
  }

  get personalDeLicencia(): PersonalSemanaServicio[] {
    const dia = this.diaSeleccionado;
    if (!dia || !this.semana) return [];
    return this.semana.personal
      .filter(p => dia.personalConLicencia.includes(p.idPersonal))
      .sort((a, b) => compararPersonalServicio(
        datosPersonalSemanaOrden(a), datosPersonalSemanaOrden(b)
      ));
  }

  get posiblesReemplazados(): PersonalSemanaServicio[] {
    const dia = this.diaSeleccionado;
    const turno = this.turnoSeleccionado;
    if (!dia || !this.semana || turno === 'ESPECIAL' ||
        this.modalidadHorario(dia, turno) !== 'TURNO' ||
        !this.tieneGrupoVigente(dia)) return [];
    const h = this.obtenerHorario(dia, turno);
    if (!h) return [];
    return this.semana.personal.filter(p =>
      dia.integrantesGrupo.includes(p.idPersonal) &&
      p.idPersonal !== this.personalSeleccionado &&
      !this.conflictoHorario(dia, p.idPersonal, h.horaDesde, h.horaHasta, false, turno)
    ).sort((a, b) => compararPersonalServicio(
      datosPersonalSemanaOrden(a), datosPersonalSemanaOrden(b)
    ));
  }

  mostrarReemplazo(dia: DiaServicioPorHorario): boolean {
    return this.turnoSeleccionado !== 'ESPECIAL' &&
      this.modalidadHorario(dia, this.turnoSeleccionado) === 'TURNO' &&
      this.tieneGrupoVigente(dia);
  }

  cambiarPersonal(idPersonal: number | null): void {
    if (!this.puedeEditarDia(this.diaSeleccionado)) return;
    this.personalSeleccionado = idPersonal;
    this.personalReemplazado = null;
  }

  cambiarTurno(turno: TurnoEdicion): void {
    if (!this.puedeEditarDia(this.diaSeleccionado)) return;
    this.turnoSeleccionado =
      turno === 'ESPECIAL' || this.puedeAsignarHorario(this.diaSeleccionado, turno)
        ? turno : 'ESPECIAL';
    this.personalReemplazado = null;
    this.descripcionServicio = '';
    this.horaDesdeEspecial = '';
    this.horaHastaEspecial = '';
    this.finalizaDiaSiguienteEspecial = false;
  }

  obtenerHorario(dia: DiaServicioPorHorario, turno: Turno): HorarioSemanaServicio | null {
    if (!this.puedeAsignarHorario(dia, turno)) return null;

    const modalidad = this.modalidadHorario(dia, turno);
    // No hay una configuración de horarios INHABIL en el sistema.
    // Si se asigna personal sin grupo en un inhábil, se utiliza
    // el horario habitual configurado, sin alterar el tipo de día.
    const tipoHorario = modalidad === 'INHABIL' ? 'LABORABLE' : modalidad;
    const horarios = this.semana?.horarios.filter(h =>
      h.tipoDia === tipoHorario && h.turno === turno
    ) || [];
    if (horarios.length !== 1) return null;
    const h = horarios[0];
    return h.horaDesde && h.horaHasta && h.horaDesde < h.horaHasta ? h : null;
  }

  textoHorario(dia: DiaServicioPorHorario, turno: Turno): string {
    if (this.soloLectura || this.diaSinCambiosOficiales(dia) || this.requiereActualizarDia(dia)) {
      const horas = [...new Set(dia.asignaciones
        .filter(a => a.turno === turno)
        .map(a => this.textoHorarioAsignado(a)))];
      return horas.length === 1 ? horas[0] :
        horas.length > 1 ? 'Ver horarios registrados' : 'Sin asignaciones';
    }
    const horario = this.obtenerHorario(dia, turno);
    return horario
      ? horario.horaDesde + ' a ' + horario.horaHasta
      : 'Sin horario válido configurado';
  }

  // ======================================================
  // VALIDACION DE SUPERPOSICIONES
  // ======================================================

  private intervaloHorario(
    fecha: string,
    desde: string | null | undefined,
    hasta: string | null | undefined,
    finalizaDiaSiguiente: boolean
  ): { inicio: number; fin: number; indeterminado: boolean } {
    const base = Date.parse(this.fechaISO(fecha) + 'T00:00:00Z');
    const aMinutos = (hora: string | null | undefined): number | null => {
      if (!hora || !/^([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/.test(hora)) return null;
      const [hh, mm, ss = 0] = hora.split(':').map(Number);
      return hh * 60 + mm + ss / 60;
    };
    const inicioMinutos = aMinutos(desde);
    const finMinutos = aMinutos(hasta);
    // Un extremo desconocido no prueba una superposición.
    // Se advierte sobre la posibilidad sin bloquear la asignación.
    const inicio = base + (inicioMinutos ?? 0) * 60000;
    const fin = finMinutos === null ? Number.POSITIVE_INFINITY :
      base + finMinutos * 60000 + (finalizaDiaSiguiente ? 86400000 : 0);
    return { inicio, fin, indeterminado: inicioMinutos === null || finMinutos === null };
  }

  private evaluarHorario(
    dia: DiaServicioPorHorario,
    idPersonal: number,
    desde: string | null | undefined,
    hasta: string | null | undefined,
    finalizaDiaSiguiente: boolean,
    turno: Turno | null,
    excluir?: AsignacionServicio
  ): { error: string | null; avisos: string[] } {
    const avisos: string[] = [];
    const candidato = this.intervaloHorario(dia.fecha, desde, hasta, finalizaDiaSiguiente);
    for (const otroDia of this.dias) {
      for (const a of otroDia.asignaciones) {
        if (a === excluir ||
            (a.personal !== idPersonal && a.personalReemplazado !== idPersonal)) continue;
        if (turno !== null && a.turno === turno &&
            this.fechaISO(otroDia.fecha) === this.fechaISO(dia.fecha)) {
          return { error: 'Ya posee una asignación o reemplazo para ese horario.', avisos };
        }
        const otro = this.intervaloHorario(
          otroDia.fecha, a.horaDesde, a.horaHasta, a.finalizaDiaSiguiente === true);
        if (candidato.inicio < otro.fin && otro.inicio < candidato.fin) {
          const detalle = this.fechaTexto(otroDia.fecha) + ' (' + this.textoHorarioAsignado(a) + ').';
          if (candidato.indeterminado || otro.indeterminado) {
            avisos.push('Posible superposición con servicio o reemplazo del ' + detalle +
              ' Falta determinar el horario.');
          } else {
            return { error: 'El horario coincide con otro servicio o reemplazo del ' + detalle, avisos };
          }
        }
      }
    }
    return { error: null, avisos: [...new Set(avisos)] };
  }

  private conflictoHorario(
    dia: DiaServicioPorHorario,
    idPersonal: number,
    desde: string | null | undefined,
    hasta: string | null | undefined,
    finalizaDiaSiguiente: boolean,
    turno: Turno | null,
    excluir?: AsignacionServicio
  ): string | null {
    return this.evaluarHorario(
      dia, idPersonal, desde, hasta, finalizaDiaSiguiente, turno, excluir).error;
  }

  private mostrarAvisosHorario(avisos: string[]): void {
    if (avisos.length) {
      Swal.fire('Asignación con advertencia', [...new Set(avisos)].join(' '), 'warning');
    }
  }

  private licenciaDiaSiguiente(
    dia: DiaServicioPorHorario, idPersonal: number, finalizaDiaSiguiente: boolean
  ): boolean {
    if (!finalizaDiaSiguiente) return false;
    const siguiente = this.dias.find(d =>
      this.fechaISO(d.fecha) === this.sumarDias(dia.fecha, 1));
    return !!siguiente && siguiente.personalConLicencia.includes(idPersonal);
  }

  // ======================================================
  // HORARIOS DE SERVICIOS ESPECIALES
  // ======================================================

  actualizarHorarioEspecial(): void {
    if (!this.puedeEditar) return;
    if (!this.horaDesdeEspecial || !this.horaHastaEspecial) {
      this.finalizaDiaSiguienteEspecial = false;
    }
  }

  private validarHorarioEspecial(
    desde: string | null,
    hasta: string | null,
    diaSiguiente: boolean
  ): string | null {
    const formato = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

    if ((desde !== null && !formato.test(desde)) ||
        (hasta !== null && !formato.test(hasta))) {
      return 'Ingrese horas válidas en formato HH:mm.';
    }
    if (hasta && !desde) {
      return 'Ingrese la hora de inicio antes de indicar la hora de finalización.';
    }
    if (diaSiguiente && (!desde || !hasta)) {
      return 'Para indicar el día siguiente, ingrese ambas horas.';
    }
    if (desde && hasta && !diaSiguiente && hasta <= desde) {
      return 'La hora de finalización debe ser posterior al inicio. Si termina al día siguiente, marque esa opción.';
    }
    return null;
  }

  textoHorarioAsignado(item: AsignacionServicio): string {
    if (!item.horaDesde) return 'Sin horario fijo';

    const desde = this.normalizarHora(item.horaDesde);
    if (!item.horaHasta) return 'Desde ' + desde + ' (fin a determinar)';

    const hasta = this.normalizarHora(item.horaHasta);
    return desde + ' - ' + hasta +
      (item.finalizaDiaSiguiente ? ' (+1 día)' : '');
  }

  async editarHorarioEspecial(item: AsignacionServicio): Promise<void> {
    const dia = this.diaSeleccionado;
    if (!dia || item.tipoServicio !== 'ESPECIAL' ||
        !this.puedeEditarDia(dia) || !dia.asignaciones.includes(item)) return;

    const confirmacion = await Swal.fire({
      title: 'Editar horario del servicio',
      html: `
        <div class="text-start">
          <label for="swal-hora-desde">Hora de inicio (opcional)</label>
          <input id="swal-hora-desde" type="time" class="form-control mb-3">
          <label for="swal-hora-hasta">Hora de finalización (opcional)</label>
          <input id="swal-hora-hasta" type="time" class="form-control mb-2">
          <div class="form-check">
            <input class="form-check-input" id="swal-dia-siguiente" type="checkbox">
            <label class="form-check-label" for="swal-dia-siguiente">
              Finaliza al día siguiente
            </label>
          </div>
          <small class="text-muted d-block mt-2">
            Deje la hora de finalización vacía si todavía no se conoce.
          </small>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Guardar horario',
      cancelButtonText: 'Cancelar',
      focusConfirm: false,
      didOpen: popup => {
        const desde = popup.querySelector<HTMLInputElement>('#swal-hora-desde')!;
        const hasta = popup.querySelector<HTMLInputElement>('#swal-hora-hasta')!;
        const siguiente = popup.querySelector<HTMLInputElement>('#swal-dia-siguiente')!;

        desde.value = item.horaDesde?.substring(0, 5) || '';
        hasta.value = item.horaHasta?.substring(0, 5) || '';
        siguiente.checked = item.finalizaDiaSiguiente === true;

        const actualizar = () => {
          siguiente.disabled = !desde.value || !hasta.value;
          if (siguiente.disabled) siguiente.checked = false;
        };
        desde.addEventListener('input', actualizar);
        hasta.addEventListener('input', actualizar);
        actualizar();
      },
      preConfirm: () => {
        const popup = Swal.getPopup()!;
        const horaDesde =
          popup.querySelector<HTMLInputElement>('#swal-hora-desde')!.value || null;
        const horaHasta =
          popup.querySelector<HTMLInputElement>('#swal-hora-hasta')!.value || null;
        const finalizaDiaSiguiente =
          popup.querySelector<HTMLInputElement>('#swal-dia-siguiente')!.checked;
        const error = this.validarHorarioEspecial(
          horaDesde, horaHasta, finalizaDiaSiguiente
        );
        if (error) {
          Swal.showValidationMessage(error);
          return false;
        }
        if (this.licenciaDiaSiguiente(dia, item.personal, finalizaDiaSiguiente)) {
          Swal.showValidationMessage('El personal se encuentra de licencia al día siguiente.');
          return false;
        }
        const conflicto = this.conflictoHorario(
          dia, item.personal, horaDesde, horaHasta, finalizaDiaSiguiente, null, item);
        if (conflicto) {
          Swal.showValidationMessage(conflicto);
          return false;
        }
        return { horaDesde, horaHasta, finalizaDiaSiguiente };
      },
    });

    if (!confirmacion.isConfirmed || !confirmacion.value ||
        this.diaSeleccionado !== dia || !this.puedeEditarDia(dia) || !dia.asignaciones.includes(item)) return;

    const nuevoHorario = confirmacion.value as {
      horaDesde: string | null;
      horaHasta: string | null;
      finalizaDiaSiguiente: boolean;
    };
    item.horaDesde = nuevoHorario.horaDesde;
    item.horaHasta = nuevoHorario.horaHasta;
    item.finalizaDiaSiguiente = nuevoHorario.finalizaDiaSiguiente;
    this.mostrarAvisosHorario(this.evaluarHorario(
      dia, item.personal, item.horaDesde, item.horaHasta,
      item.finalizaDiaSiguiente === true, null, item).avisos);
  }

  // ======================================================
  // ASIGNACION INDIVIDUAL
  // ======================================================
  agregarAsignacion(): void {
    const dia = this.diaSeleccionado;
    if (!dia || !this.puedeEditarDia(dia)) return;

    const personal = this.personalDisponible.find(p => p.idPersonal === this.personalSeleccionado);
    if (!personal) {
      Swal.fire('Atención', 'Seleccione personal disponible.', 'warning');
      return;
    }

    const especial = this.turnoSeleccionado === 'ESPECIAL';
    if (!especial && !this.puedeAsignarHorario(dia, this.turnoSeleccionado as Turno)) {
      Swal.fire(
        'Atención',
        'El horario seleccionado no posee una rotación de grupo vigente.',
        'warning'
      );
      return;
    }

    let horaDesde: string | null = null;
    let horaHasta: string | null = null;
    let finalizaDiaSiguiente = false;
    let turno: Turno | null = null;
    let tipoServicio: AsignacionServicio['tipoServicio'];

    if (especial) {
      if (!this.descripcionServicio.trim()) {
        Swal.fire('Atención', 'Ingrese la descripción del servicio especial.', 'warning');
        return;
      }

      horaDesde = this.horaDesdeEspecial || null;
      horaHasta = this.horaHastaEspecial || null;
      finalizaDiaSiguiente = this.finalizaDiaSiguienteEspecial;

      const errorHorario = this.validarHorarioEspecial(
        horaDesde, horaHasta, finalizaDiaSiguiente
      );

      if (errorHorario) {
        Swal.fire('Atención', errorHorario, 'warning');
        return;
      }

      tipoServicio = 'ESPECIAL';
    } else {
      turno = this.turnoSeleccionado as Turno;
      const horario = this.obtenerHorario(dia, turno);
      if (!horario) {
        Swal.fire('Atención', 'No existe un horario válido para este turno.', 'warning');
        return;
      }
      tipoServicio = this.modalidadHorario(dia, turno) === 'TURNO' ? 'TURNO' : 'HABITUAL';
      horaDesde = horario.horaDesde;
      horaHasta = horario.horaHasta;
    }

    if (this.licenciaDiaSiguiente(dia, personal.idPersonal, finalizaDiaSiguiente)) {
      Swal.fire('Atención', 'El personal se encuentra de licencia al día siguiente.', 'warning');
      return;
    }

    const revision = this.evaluarHorario(
      dia, personal.idPersonal, horaDesde, horaHasta, finalizaDiaSiguiente, turno);
    if (revision.error) {
      Swal.fire('Atención', revision.error, 'warning');
      return;
    }

    let reemplazado: number | null = null;
    if (tipoServicio === 'TURNO' && this.personalReemplazado !== null) {
      if (!this.posiblesReemplazados.some(p => p.idPersonal === this.personalReemplazado)) {
        Swal.fire('Atención', 'El personal a reemplazar no es válido.', 'warning');
        return;
      }
      reemplazado = this.personalReemplazado;
    }

    const avisosReemplazo = reemplazado !== null
      ? this.evaluarHorario(dia, reemplazado, horaDesde, horaHasta,
          finalizaDiaSiguiente, turno).avisos : [];

    dia.asignaciones.push({
      personal: personal.idPersonal,
      nombrePersonal: personal.nombre,
      apellidoPersonal: personal.apellido,
      jerarquiaPersonal: personal.jerarquia,
      plazaPersonal: personal.plaza,
      tipoServicio,
      turno,
      horaDesde,
      horaHasta,
      finalizaDiaSiguiente,
      descripcion: especial ? this.descripcionServicio.trim() : null,
      esReemplazo: reemplazado !== null,
      personalReemplazado: reemplazado,
      observaciones: this.observaciones.trim() || null,
    });

    this.limpiarFormulario();
    this.mostrarAvisosHorario([...revision.avisos, ...avisosReemplazo]);
  }

  // Orden visual: conserva el array original y las referencias de los
  // objetos (editar/quitar asignaciones continúa funcionando igual).
  ordenarAsignaciones<T extends AsignacionServicio | DetalleServicio>(
    asignaciones: readonly T[]
  ): T[] {
    return [...asignaciones].sort((a, b) => compararPersonalServicio(
      datosAsignacionOrden(a), datosAsignacionOrden(b)
    ));
  }

  asignacionesPorTurno(turno: TurnoEdicion): AsignacionServicio[] {
    const asignaciones = this.diaSeleccionado?.asignaciones || [];
    return this.ordenarAsignaciones(asignaciones.filter(item =>
      turno === 'ESPECIAL' ? item.tipoServicio === 'ESPECIAL' : item.turno === turno
    ));
  }

  cambiarHorario(item: AsignacionServicio): void {
    const dia = this.diaSeleccionado;
    if (!dia || !this.puedeEditarDia(dia) || !dia.asignaciones.includes(item) ||
        item.tipoServicio === 'ESPECIAL' || !item.turno) return;
    const nuevoTurno: Turno = item.turno === 'MANANA' ? 'TARDE' : 'MANANA';
    const horario = this.obtenerHorario(dia, nuevoTurno);
    if (!horario) {
      Swal.fire('Atención', 'No se encuentra habilitado o configurado el nuevo horario.', 'warning');
      return;
    }
    const nuevoTipo = this.modalidadHorario(dia, nuevoTurno) === 'TURNO' ? 'TURNO' : 'HABITUAL';
    if (item.esReemplazo && nuevoTipo === 'HABITUAL') {
      Swal.fire('Atención', 'Quite el reemplazo y cargue una asignación habitual en el nuevo horario.', 'warning');
      return;
    }
    const conflicto = this.conflictoHorario(
      dia, item.personal, horario.horaDesde, horario.horaHasta, false, nuevoTurno, item);
    const conflictoReemplazo = item.personalReemplazado !== null && item.personalReemplazado !== undefined
      ? this.conflictoHorario(dia, item.personalReemplazado,
          horario.horaDesde, horario.horaHasta, false, nuevoTurno, item)
      : null;
    if (conflicto || conflictoReemplazo) {
      Swal.fire('Atención', conflicto || conflictoReemplazo || '', 'warning');
      return;
    }
    item.turno = nuevoTurno;
    item.tipoServicio = nuevoTipo;
    item.horaDesde = horario.horaDesde;
    item.horaHasta = horario.horaHasta;
    item.finalizaDiaSiguiente = false;
    const revision = this.evaluarHorario(dia, item.personal, item.horaDesde,
      item.horaHasta, false, nuevoTurno, item);
    const avisosReemplazo = item.personalReemplazado != null
      ? this.evaluarHorario(dia, item.personalReemplazado, item.horaDesde,
        item.horaHasta, false, nuevoTurno, item).avisos : [];
    this.mostrarAvisosHorario([...revision.avisos, ...avisosReemplazo]);
  }

  async quitarAsignacion(item: AsignacionServicio): Promise<void> {
    const dia = this.diaSeleccionado;
    if (!dia || !this.puedeEditarDia(dia) || !dia.asignaciones.includes(item)) return;
    const confirmacion = await Swal.fire({
      title: '¿Quitar asignación?',
      text: item.apellidoPersonal + ', ' + item.nombrePersonal,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Quitar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc3545',
    });
    if (!confirmacion.isConfirmed || !this.puedeEditarDia(dia) ||
        this.diaSeleccionado !== dia || !dia.asignaciones.includes(item)) return;
    // Quitar exclusivamente la asignación elegida, no las demás del día.
    dia.asignaciones = dia.asignaciones.filter(a => a !== item);
  }

  nombreCompleto(idPersonal: number | null): string {
    if (idPersonal == null) return '-';
    const p = this.semana?.personal.find(persona => persona.idPersonal === idPersonal);
    if (p) return p.apellido + ', ' + p.nombre;
    for (const dia of this.dias) {
      const guardado = dia.asignaciones.find(a => a.personal === idPersonal);
      if (guardado) return guardado.apellidoPersonal + ', ' + guardado.nombrePersonal;
    }
    return 'Personal N.º ' + idPersonal;
  }

  limpiarFormulario(): void {
    this.personalSeleccionado = null;
    this.turnoSeleccionado =
      this.puedeAsignarHorario(this.diaSeleccionado, 'MANANA') ? 'MANANA' :
      this.puedeAsignarHorario(this.diaSeleccionado, 'TARDE') ? 'TARDE' : 'ESPECIAL';
    this.descripcionServicio = '';
    this.horaDesdeEspecial = '';
    this.horaHastaEspecial = '';
    this.finalizaDiaSiguienteEspecial = false;
    this.personalReemplazado = null;
    this.observaciones = '';
  }

  // ======================================================
  // ASIGNACION MULTIPLE
  // ======================================================
  toggleAsignacionMultiple(): void {
    if (!this.puedeEditar) return;
    this.mostrarAsignacionMultiple = !this.mostrarAsignacionMultiple;
    if (this.mostrarAsignacionMultiple && this.diasMultiple.length === 0) {
      this.seleccionarDiasLaborables();
    }
  }

  // La selección múltiple abarca varios días, por eso no prioriza el
  // grupo de un único día. Ordena todo el personal sin mutar la semana.
  get personalParaAsignacionMultiple(): PersonalSemanaServicio[] {
    return [...(this.semana?.personal || [])].sort((a, b) =>
      compararPersonalServicio(datosPersonalSemanaOrden(a), datosPersonalSemanaOrden(b))
    );
  }

  get diasLaborablesMultiple(): DiaServicioPorHorario[] {
    return this.dias.filter(dia => this.esDiaLaborable(dia) && this.puedeAsignarMultiple(dia));
  }

  get diasDisponiblesMultiple(): DiaServicioPorHorario[] {
    return this.dias.filter(dia => this.puedeAsignarMultiple(dia));
  }

  seleccionarPersonalMultiple(idPersonal: number, seleccionado: boolean): void {
    if (!this.puedeEditar) return;
    if (seleccionado) {
      if (!this.personalMultiple.includes(idPersonal)) this.personalMultiple.push(idPersonal);
    } else {
      this.personalMultiple = this.personalMultiple.filter(id => id !== idPersonal);
    }
  }

  personalMultipleSeleccionado(idPersonal: number): boolean {
    return this.personalMultiple.includes(idPersonal);
  }

  seleccionarTodoPersonal(): void {
    if (!this.puedeEditar) return;
    this.personalMultiple = this.personalParaAsignacionMultiple.map(p => p.idPersonal);
  }

  quitarTodoPersonal(): void {
    if (!this.puedeEditar) return;
    this.personalMultiple = [];
  }

  seleccionarDiasLaborables(): void {
    if (!this.puedeEditar) return;
    this.diasMultiple = this.diasLaborablesMultiple.map(dia => this.fechaISO(dia.fecha));
  }

  seleccionarDiaMultiple(fecha: string, seleccionado: boolean): void {
    if (!this.puedeEditar) return;
    const normalizada = this.fechaISO(fecha);
    if (seleccionado) {
      if (!this.diasDisponiblesMultiple.some(d => this.fechaISO(d.fecha) === normalizada)) return;
      if (!this.diasMultiple.includes(normalizada)) this.diasMultiple.push(normalizada);
    } else {
      this.diasMultiple = this.diasMultiple.filter(dia => dia !== normalizada);
    }
  }

  diaMultipleSeleccionado(fecha: string): boolean {
    return this.diasMultiple.includes(this.fechaISO(fecha));
  }

  quitarTodosDias(): void {
    if (!this.puedeEditar) return;
    this.diasMultiple = [];
  }

  get resumenAsignacionMultiple(): ResumenMultiple {
    const resultado: ResumenMultiple = { total: 0, pendientes: [], omitidos: [], avisos: [] };
    if (!this.semana) return resultado;

    const diasSeleccionados = this.diasDisponiblesMultiple.filter(
      d => this.diasMultiple.includes(this.fechaISO(d.fecha))
    );
    const personas = this.personalParaAsignacionMultiple
      .filter(p => this.personalMultiple.includes(p.idPersonal));

    for (const dia of diasSeleccionados) {
      const horario = this.obtenerHorario(dia, this.turnoMultiple);
      for (const persona of personas) {
        resultado.total++;
        let motivo: string | null = null;

        if (dia.personalConLicencia.includes(persona.idPersonal)) {
          motivo = 'Personal de licencia';
        } else if (!dia.personalDisponible.includes(persona.idPersonal)) {
          motivo = 'Personal no disponible';
        } else if (!horario) {
          motivo = 'Horario no configurado o inválido';
        } else {
          const revision = this.evaluarHorario(
            dia, persona.idPersonal, horario.horaDesde, horario.horaHasta,
            false, this.turnoMultiple);
          motivo = revision.error;
          if (!motivo && revision.avisos.length) {
            resultado.avisos.push({
              fecha: dia.fecha,
              personal: persona.apellido + ', ' + persona.nombre,
              motivo: revision.avisos.join(' ')
            });
          }
        }

        if (motivo || !horario) {
          resultado.omitidos.push({
            fecha: dia.fecha,
            personal: persona.apellido + ', ' + persona.nombre,
            motivo: motivo || 'Horario no disponible',
          });
          continue;
        }

        resultado.pendientes.push({
          dia,
          asignacion: {
            personal: persona.idPersonal,
            nombrePersonal: persona.nombre,
            apellidoPersonal: persona.apellido,
            jerarquiaPersonal: persona.jerarquia,
            plazaPersonal: persona.plaza,
            tipoServicio: 'HABITUAL',
            turno: this.turnoMultiple,
            horaDesde: horario.horaDesde,
            horaHasta: horario.horaHasta,
            finalizaDiaSiguiente: false,
            descripcion: null,
            esReemplazo: false,
            personalReemplazado: null,
            observaciones: this.observacionesMultiple.trim() || null,
          },
        });
      }
    }

    return resultado;
  }

  async aplicarAsignacionMultiple(): Promise<void> {
    if (!this.puedeEditar) return;
    this.aplicandoMultiple = true;

    try {
      const resumen = this.resumenAsignacionMultiple;
      if (!resumen.pendientes.length) {
        Swal.fire('Atención', 'No existen asignaciones válidas para aplicar.', 'warning');
        return;
      }

      const clave = (r: ResumenMultiple): string =>
        JSON.stringify({
          pendientes: r.pendientes.map(i => ({
            fecha: this.fechaISO(i.dia.fecha),
            asignacion: i.asignacion,
          })),
          omitidos: r.omitidos,
          avisos: r.avisos,
        });

      const clavePrevia = clave(resumen);
      const cantidadInhabiles = resumen.pendientes.filter(i =>
        this.modalidadHorario(i.dia, this.turnoMultiple) === 'INHABIL'
      ).length;

      const confirmacion = await Swal.fire({
        title: '¿Aplicar asignación múltiple?',
        text: 'Se agregarán ' + resumen.pendientes.length +
          ' asignaciones y se omitirán ' + resumen.omitidos.length + '.' +
          (cantidadInhabiles ? ' Incluye ' + cantidadInhabiles +
            ' asignación(es) en horarios inhábiles. El día conservará su modalidad.' : '') +
          (resumen.avisos.length ? ' Hay ' + resumen.avisos.length + ' asignaciones con posible superposición. Revise las advertencias.' : ''),
        icon: resumen.avisos.length || cantidadInhabiles ? 'warning' : 'question',
        showCancelButton: true,
        confirmButtonText: 'Aplicar asignaciones',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#198754',
      });
      if (!confirmacion.isConfirmed) return;

      const actualizado = this.resumenAsignacionMultiple;
      if (clave(actualizado) !== clavePrevia) {
        Swal.fire('Atención', 'Las asignaciones cambiaron. Revise el resumen y vuelva a confirmar.', 'warning');
        return;
      }

      for (const item of actualizado.pendientes) {
        item.dia.asignaciones.push(item.asignacion);
      }

      this.personalMultiple = [];
      this.observacionesMultiple = '';
      this.limpiarFormulario();

      await Swal.fire(
        'Asignaciones realizadas',
        'Se agregaron ' + actualizado.pendientes.length +
          ' asignaciones y se omitieron ' + actualizado.omitidos.length + '.' +
        (actualizado.avisos.length ? ' Se conservaron las advertencias de posibles superposiciones.' : ''),
        actualizado.avisos.length ? 'warning' : 'success'
      );
    } finally {
      this.aplicandoMultiple = false;
    }
  }

  reiniciarAsignacionMultiple(): void {
    this.personalMultiple = [];
    this.diasMultiple = [];
    this.turnoMultiple = 'MANANA';
    this.observacionesMultiple = '';
    this.mostrarAsignacionMultiple = false;
  }

  // ======================================================
  // INDICADORES
  // ======================================================
  get totalAsignaciones(): number {
    return this.dias.reduce((total, d) => total + d.asignaciones.length, 0);
  }

  get totalDiasTurno(): number {
    return this.dias.filter(d => this.tieneHorarioTurno(d) && !d.turnoAnulado).length;
  }

  get totalDiasTurnoAnulado(): number {
    return this.dias.filter(d => d.turnoAnulado === true).length;
  }

  get totalPersonalConLicencia(): number {
    const ids = new Set<number>();
    this.dias.forEach(d => d.personalConLicencia.forEach(id => ids.add(id)));
    return ids.size;
  }

  // ======================================================
  // CAMBIOS SIN GUARDAR
  // ======================================================
  get cambiosPendientes(): boolean {
    return !!this.semana && !this.soloLectura &&
      (this.huellaSolicitud(this.armarSolicitud()) !== this.huellaGuardada ||
        (this.esRectificacion &&
          this.motivoRectificacion.trim() !== (this.planilla?.motivoRectificacion ?? '').trim()));
  }

  @HostListener('window:beforeunload', ['$event'])
  antesDeSalir(event: BeforeUnloadEvent): void {
    if (this.cambiosPendientes || this.guardando || this.gestionRectificacion || this.faseConfirmacion !== null) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  private async confirmarCambiosPendientes(): Promise<boolean> {
    if (!this.cambiosPendientes) return true;
    const confirmacion = await Swal.fire({
      title: 'Cambios sin guardar',
      text: 'Si continúa, perderá los cambios no guardados. El borrador almacenado anteriormente se conservará.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Descartar cambios',
      cancelButtonText: 'Cancelar',
    });
    return confirmacion.isConfirmed;
  }

  // ======================================================
  // FECHAS (SIN DESPLAZAMIENTO DE ZONA HORARIA)
  // ======================================================
  private fechaLocalActual(): string {
    const fecha = new Date();
    return [
      fecha.getFullYear(),
      String(fecha.getMonth() + 1).padStart(2, '0'),
      String(fecha.getDate()).padStart(2, '0'),
    ].join('-');
  }

  private obtenerLunesActual(): string {
    const fecha = new Date();
    return this.sumarDias(this.fechaLocalActual(), -((fecha.getDay() + 6) % 7));
  }

  fechaISO(fecha: string): string {
    return String(fecha).substring(0, 10);
  }

  sumarDias(fecha: string, cantidad: number): string {
    const date = new Date(this.fechaISO(fecha) + 'T00:00:00Z');
    if (isNaN(date.getTime())) return '';
    date.setUTCDate(date.getUTCDate() + cantidad);
    return date.toISOString().substring(0, 10);
  }

  esLunes(fecha: string): boolean {
    return new Date(fecha + 'T00:00:00Z').getUTCDay() === 1;
  }

  fechaTexto(fecha: string): string {
    const partes = this.fechaISO(fecha).split('-');
    return partes.length === 3 ? partes[2] + '/' + partes[1] + '/' + partes[0] : '-';
  }

  async back(): Promise<void> {
    if (!this.ocupado && await this.confirmarCambiosPendientes()) {
      this.router.navigate(['/pages/panel_personal']);
    }
  }
}
