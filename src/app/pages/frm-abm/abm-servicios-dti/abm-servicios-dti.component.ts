import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import Swal from 'sweetalert2';

import { ServicioDTIService } from 'src/app/services/componentes/servicio-dti.service';

import {
  ServicioSemana,
  DiaServicioEdicion,
  PersonalSemanaServicio,
  AsignacionServicio,
  HorarioSemanaServicio,
} from 'src/app/modelos/componentes/servicioSemana';

type Turno = 'MANANA' | 'TARDE';

type TurnoEdicion = Turno | 'ESPECIAL';

interface ResumenMultiple {
  total: number;
  pendientes: {
    dia: DiaServicioEdicion;
    asignacion: AsignacionServicio;
  }[];
  omitidos: {
    fecha: string;
    personal: string;
    motivo: string;
  }[];
}

@Component({
  selector: 'app-abm-servicios-dti',
  templateUrl: './abm-servicios-dti.component.html',
  styleUrls: ['./abm-servicios-dti.component.scss'],
})
export class AbmServiciosDtiComponent implements OnInit {
  cargando = false;

  semana: ServicioSemana | null = null;

  dias: DiaServicioEdicion[] = [];

  diaSeleccionado: DiaServicioEdicion | null = null;

  fechaDesde = '';

  // ======================================================
  // ASIGNACION INDIVIDUAL
  // ======================================================

  personalSeleccionado: number | null = null;

  turnoSeleccionado: TurnoEdicion = 'MANANA';

  descripcionServicio = '';

  horaDesdeEspecial = '';

  horaHastaEspecial = '';

  personalReemplazado: number | null = null;

  observaciones = '';

  // ======================================================
  // ASIGNACION MULTIPLE
  // ======================================================

  mostrarAsignacionMultiple = false;

  aplicandoMultiple = false;

  personalMultiple: number[] = [];

  diasMultiple: string[] = [];

  turnoMultiple: Turno = 'MANANA';

  observacionesMultiple = '';

  constructor(
    private wsdl: ServicioDTIService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.fechaDesde = this.obtenerLunesActual();

    this.consultarSemana();
  }

  // ======================================================
  // CONSULTA Y NAVEGACION SEMANAL
  // ======================================================

  async consultarSemana(): Promise<void> {
    if (this.cargando || this.aplicandoMultiple) {
      return;
    }

    if (!this.fechaDesde || !this.esLunes(this.fechaDesde)) {
      Swal.fire(
        'Atención',
        'Seleccione un lunes para iniciar la semana.',
        'warning',
      );

      return;
    }

    if (!(await this.confirmarCambiosPendientes())) {
      return;
    }

    await this.cargarSemana(this.fechaDesde);
  }

  private async cargarSemana(fecha: string): Promise<void> {
    this.cargando = true;

    try {
      const response: any = await firstValueFrom(
        this.wsdl.previsualizar(fecha),
      );

      const result =
        typeof response === 'string' ? JSON.parse(response) : response;

      if (result?.code !== '200' || !result.dato) {
        Swal.fire(
          'Atención',
          result?.message || 'No fue posible preparar la semana.',
          'warning',
        );

        return;
      }

      const semana: ServicioSemana = result.dato;

      this.semana = semana;

      this.fechaDesde = this.fechaISO(semana.fechaDesde);

      // ==================================================
      // PREPARAR DIAS DE LA SEMANA
      // CONTEMPLAR ROTACIONES ANULADAS
      // ==================================================

      this.dias = (semana.dias || []).map((dia) => {
        const turnoAnulado = dia.turnoAnulado === true;

        const tipoDia = turnoAnulado ? 'INHABIL' : dia.tipoDia;

        return {
          ...dia,

          tipoDia,

          tipoDiaOriginal: tipoDia,

          turnoAnulado,

          motivoAnulacion: dia.motivoAnulacion ?? null,

          generaTurno: turnoAnulado ? false : dia.generaTurno,

          grupoTurno: turnoAnulado ? null : dia.grupoTurno,

          nombreGrupo: turnoAnulado ? null : dia.nombreGrupo,

          integrantesGrupo: turnoAnulado ? [] : dia.integrantesGrupo,

          asignaciones: [],
        };
      });

      const hoy = this.fechaLocalActual();

      this.diaSeleccionado =
        this.dias.find((dia) => this.fechaISO(dia.fecha) === hoy) ||
        this.dias[0] ||
        null;

      this.limpiarFormulario();

      this.reiniciarAsignacionMultiple();
    } catch (error: any) {
      let respuesta = error?.error;

      if (typeof respuesta === 'string') {
        try {
          respuesta = JSON.parse(respuesta);
        } catch {
          respuesta = null;
        }
      }

      Swal.fire(
        'Error',
        respuesta?.message || 'No fue posible consultar la semana.',
        'error',
      );
    } finally {
      this.cargando = false;
    }
  }

  // ======================================================
  // CAMBIAR SEMANA
  // ======================================================

  async cambiarSemana(cantidad: number): Promise<void> {
    if (this.cargando || this.aplicandoMultiple) {
      return;
    }

    if (!(await this.confirmarCambiosPendientes())) {
      return;
    }

    const base = this.semana
      ? this.fechaISO(this.semana.fechaDesde)
      : this.fechaDesde;

    const fecha = this.sumarDias(base, cantidad * 7);

    if (fecha && this.esLunes(fecha)) {
      await this.cargarSemana(fecha);
    }
  }

  seleccionarDia(dia: DiaServicioEdicion): void {
    this.diaSeleccionado = dia;

    this.limpiarFormulario();
  }

  // ======================================================
  // CLASIFICACION DEL DIA
  // ======================================================

  puedeCambiarTipoDia(): boolean {
    const dia = this.diaSeleccionado;

    return (
      !!dia &&
      !dia.turnoAnulado &&
      dia.esFeriado &&
      !dia.generaTurno &&
      !dia.esFinDeSemana &&
      !dia.rotacionTurno
    );
  }

  cambiarTipoDia(tipoDia: string): void {
    const dia = this.diaSeleccionado;

    if (!dia || !this.puedeCambiarTipoDia()) {
      return;
    }

    if (tipoDia !== 'LABORABLE' && tipoDia !== 'INHABIL') {
      return;
    }

    if (dia.tipoDia === tipoDia) {
      return;
    }

    if (dia.asignaciones.some((item) => item.tipoServicio !== 'ESPECIAL')) {
      Swal.fire(
        'Atención',
        'Quite las asignaciones habituales antes de cambiar el tipo de día.',
        'warning',
      );

      return;
    }

    dia.tipoDia = tipoDia;

    if (tipoDia !== 'LABORABLE') {
      this.seleccionarDiaMultiple(dia.fecha, false);
    }

    this.limpiarFormulario();
  }

  // ======================================================
  // DIAS CON TURNO ANULADO
  // ======================================================

  etiquetaTipoDia(dia: DiaServicioEdicion): string {
    return dia.turnoAnulado ? 'TURNO ANULADO' : dia.tipoDia;
  }

  puedeAsignarServicioRegular(dia: DiaServicioEdicion | null): boolean {
    return (
      !!dia &&
      !dia.turnoAnulado &&
      (dia.tipoDia === 'LABORABLE' || dia.tipoDia === 'TURNO')
    );
  }

  esDiaLaborable(dia: DiaServicioEdicion): boolean {
    return dia.tipoDia === 'LABORABLE' && !dia.turnoAnulado;
  }

  advertenciasDia(dia: DiaServicioEdicion): string[] {
    const advertencias = dia.advertencias || [];

    // La anulación ya se muestra en un panel específico.

    return dia.turnoAnulado
      ? advertencias.filter(
          (mensaje) =>
            mensaje !== 'La rotación de este día se encuentra anulada.',
        )
      : advertencias;
  }

  // ======================================================
  // DISPONIBILIDAD Y REEMPLAZOS
  // ======================================================

  get personalDisponible(): PersonalSemanaServicio[] {
    const dia = this.diaSeleccionado;

    if (!dia || !this.semana) {
      return [];
    }

    const ocupados = new Set(dia.asignaciones.map((item) => item.personal));

    const reemplazados = new Set(
      dia.asignaciones.map((item) => item.personalReemplazado),
    );

    return this.semana.personal
      .filter(
        (p) =>
          dia.personalDisponible.includes(p.idPersonal) &&
          !dia.personalConLicencia.includes(p.idPersonal) &&
          !ocupados.has(p.idPersonal) &&
          !reemplazados.has(p.idPersonal),
      )
      .sort((a, b) => {
        const grupoA = dia.integrantesGrupo.includes(a.idPersonal) ? 0 : 1;

        const grupoB = dia.integrantesGrupo.includes(b.idPersonal) ? 0 : 1;

        return (
          grupoA - grupoB ||
          a.apellido.localeCompare(b.apellido, 'es') ||
          a.nombre.localeCompare(b.nombre, 'es')
        );
      });
  }

  esIntegranteGrupo(idPersonal: number): boolean {
    const dia = this.diaSeleccionado;

    return (
      !!dia && !dia.turnoAnulado && dia.integrantesGrupo.includes(idPersonal)
    );
  }

  // ======================================================
  // PERSONAL DE LICENCIA
  // ======================================================

  get personalDeLicencia(): PersonalSemanaServicio[] {
    const dia = this.diaSeleccionado;

    if (!dia || !this.semana) {
      return [];
    }

    return this.semana.personal.filter((p) =>
      dia.personalConLicencia.includes(p.idPersonal),
    );
  }

  // ======================================================
  // POSIBLES REEMPLAZADOS
  // ======================================================

  get posiblesReemplazados(): PersonalSemanaServicio[] {
    const dia = this.diaSeleccionado;

    if (!dia || !this.semana || dia.turnoAnulado || dia.tipoDia !== 'TURNO') {
      return [];
    }

    return this.semana.personal.filter(
      (p) =>
        dia.integrantesGrupo.includes(p.idPersonal) &&
        p.idPersonal !== this.personalSeleccionado &&
        !dia.asignaciones.some(
          (a) =>
            a.personal === p.idPersonal ||
            a.personalReemplazado === p.idPersonal,
        ),
    );
  }

  cambiarPersonal(idPersonal: number | null): void {
    this.personalSeleccionado = idPersonal;

    this.personalReemplazado = null;
  }

  cambiarTurno(turno: TurnoEdicion): void {
    this.turnoSeleccionado =
      turno === 'ESPECIAL' ||
      this.puedeAsignarServicioRegular(this.diaSeleccionado)
        ? turno
        : 'ESPECIAL';

    this.personalReemplazado = null;

    this.descripcionServicio = '';

    this.horaDesdeEspecial = '';

    this.horaHastaEspecial = '';
  }

  // ======================================================
  // HORARIOS
  // ======================================================

  obtenerHorario(
    dia: DiaServicioEdicion,
    turno: Turno,
  ): HorarioSemanaServicio | null {
    if (!this.puedeAsignarServicioRegular(dia)) {
      return null;
    }

    const horarios =
      this.semana?.horarios.filter(
        (h) => h.tipoDia === dia.tipoDia && h.turno === turno,
      ) || [];

    if (horarios.length !== 1) {
      return null;
    }

    const h = horarios[0];

    return h.horaDesde && h.horaHasta && h.horaDesde < h.horaHasta ? h : null;
  }

  textoHorario(dia: DiaServicioEdicion, turno: Turno): string {
    const horario = this.obtenerHorario(dia, turno);

    return horario
      ? horario.horaDesde + ' a ' + horario.horaHasta
      : 'Sin horario válido configurado';
  }

  // ======================================================
  // ASIGNACION INDIVIDUAL
  // ======================================================

  agregarAsignacion(): void {
    const dia = this.diaSeleccionado;

    if (!dia || this.cargando || this.aplicandoMultiple) {
      return;
    }

    const personal = this.personalDisponible.find(
      (p) => p.idPersonal === this.personalSeleccionado,
    );

    if (!personal) {
      Swal.fire('Atención', 'Seleccione personal disponible.', 'warning');

      return;
    }

    const especial = this.turnoSeleccionado === 'ESPECIAL';

    // ==================================================
    // VALIDAR TURNO ANULADO O DIA INHABIL
    // ==================================================

    if (!especial && !this.puedeAsignarServicioRegular(dia)) {
      Swal.fire(
        'Atención',

        dia.turnoAnulado
          ? 'El turno está anulado. Solo se permiten servicios especiales.'
          : 'El día inhábil no admite servicios habituales.',

        'warning',
      );

      return;
    }

    let horaDesde: string | null = null;

    let horaHasta: string | null = null;

    let turno: Turno | null = null;

    let tipoServicio: AsignacionServicio['tipoServicio'];

    // ==================================================
    // SERVICIO ESPECIAL
    // ==================================================

    if (especial) {
      if (!this.descripcionServicio.trim()) {
        Swal.fire(
          'Atención',
          'Ingrese la descripción del servicio especial.',
          'warning',
        );

        return;
      }

      const tieneHorario = !!this.horaDesdeEspecial || !!this.horaHastaEspecial;

      if (
        tieneHorario &&
        (!this.horaDesdeEspecial ||
          !this.horaHastaEspecial ||
          this.horaHastaEspecial <= this.horaDesdeEspecial)
      ) {
        Swal.fire(
          'Atención',
          'Ingrese un horario especial válido dentro del mismo día.',
          'warning',
        );

        return;
      }

      tipoServicio = 'ESPECIAL';

      horaDesde = this.horaDesdeEspecial || null;

      horaHasta = this.horaHastaEspecial || null;
    }

    // ==================================================
    // SERVICIO HABITUAL O TURNO
    // ==================================================
    else {
      turno = this.turnoSeleccionado as Turno;

      const horario = this.obtenerHorario(dia, turno);

      if (!horario) {
        Swal.fire(
          'Atención',
          'No existe un horario válido para este turno.',
          'warning',
        );

        return;
      }

      tipoServicio = dia.tipoDia === 'TURNO' ? 'TURNO' : 'HABITUAL';

      horaDesde = horario.horaDesde;

      horaHasta = horario.horaHasta;
    }

    // ==================================================
    // VALIDAR REEMPLAZO
    // ==================================================

    let reemplazado: number | null = null;

    if (tipoServicio === 'TURNO' && this.personalReemplazado !== null) {
      if (
        !this.posiblesReemplazados.some(
          (p) => p.idPersonal === this.personalReemplazado,
        )
      ) {
        Swal.fire(
          'Atención',
          'El personal a reemplazar no es válido.',
          'warning',
        );

        return;
      }

      reemplazado = this.personalReemplazado;
    }

    // ==================================================
    // AGREGAR ASIGNACION
    // ==================================================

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

      descripcion: especial ? this.descripcionServicio.trim() : null,

      esReemplazo: reemplazado !== null,

      personalReemplazado: reemplazado,

      observaciones: this.observaciones.trim() || null,
    });

    this.limpiarFormulario();
  }

  // ======================================================
  // ASIGNACIONES POR TURNO
  // ======================================================

  asignacionesPorTurno(turno: TurnoEdicion): AsignacionServicio[] {
    const asignaciones = this.diaSeleccionado?.asignaciones || [];

    if (
      turno !== 'ESPECIAL' &&
      !this.puedeAsignarServicioRegular(this.diaSeleccionado)
    ) {
      return [];
    }

    return asignaciones.filter((item) =>
      turno === 'ESPECIAL'
        ? item.tipoServicio === 'ESPECIAL'
        : item.turno === turno,
    );
  }

  // ======================================================
  // INTERCAMBIAR MAÑANA / TARDE
  // ======================================================

  cambiarHorario(item: AsignacionServicio): void {
    const dia = this.diaSeleccionado;

    if (
      !dia ||
      !this.puedeAsignarServicioRegular(dia) ||
      item.tipoServicio === 'ESPECIAL' ||
      !item.turno
    ) {
      return;
    }

    const nuevoTurno: Turno = item.turno === 'MANANA' ? 'TARDE' : 'MANANA';

    const horario = this.obtenerHorario(dia, nuevoTurno);

    if (!horario) {
      Swal.fire(
        'Atención',
        'No se encuentra configurado el nuevo horario.',
        'warning',
      );

      return;
    }

    item.turno = nuevoTurno;

    item.horaDesde = horario.horaDesde;

    item.horaHasta = horario.horaHasta;
  }

  // ======================================================
  // QUITAR ASIGNACION
  // ======================================================

  async quitarAsignacion(item: AsignacionServicio): Promise<void> {
    const dia = this.diaSeleccionado;

    if (!dia) {
      return;
    }

    const confirmacion = await Swal.fire({
      title: '¿Quitar asignación?',

      text: item.apellidoPersonal + ', ' + item.nombrePersonal,

      icon: 'question',

      showCancelButton: true,

      confirmButtonText: 'Quitar',

      cancelButtonText: 'Cancelar',

      confirmButtonColor: '#dc3545',
    });

    if (!confirmacion.isConfirmed) {
      return;
    }

    dia.asignaciones = dia.asignaciones.filter(
      (a) => a.personal !== item.personal,
    );
  }

  nombreCompleto(idPersonal: number | null): string {
    const p = this.semana?.personal.find(
      (persona) => persona.idPersonal === idPersonal,
    );

    return p ? p.apellido + ', ' + p.nombre : '-';
  }

  // ======================================================
  // LIMPIAR FORMULARIO
  // ======================================================

  limpiarFormulario(): void {
    this.personalSeleccionado = null;

    this.turnoSeleccionado =
      this.diaSeleccionado &&
      !this.puedeAsignarServicioRegular(this.diaSeleccionado)
        ? 'ESPECIAL'
        : 'MANANA';

    this.descripcionServicio = '';

    this.horaDesdeEspecial = '';

    this.horaHastaEspecial = '';

    this.personalReemplazado = null;

    this.observaciones = '';
  }

  // ======================================================
  // ASIGNACION MULTIPLE
  // ======================================================

  toggleAsignacionMultiple(): void {
    if (this.cargando || this.aplicandoMultiple) {
      return;
    }

    this.mostrarAsignacionMultiple = !this.mostrarAsignacionMultiple;

    if (this.mostrarAsignacionMultiple && this.diasMultiple.length === 0) {
      this.seleccionarDiasLaborables();
    }
  }

  // EXCLUIR TURNOS ANULADOS DE LA ASIGNACION MULTIPLE

  get diasLaborablesMultiple(): DiaServicioEdicion[] {
    return this.dias.filter((dia) => this.esDiaLaborable(dia));
  }

  seleccionarPersonalMultiple(idPersonal: number, seleccionado: boolean): void {
    if (seleccionado) {
      if (!this.personalMultiple.includes(idPersonal)) {
        this.personalMultiple.push(idPersonal);
      }
    } else {
      this.personalMultiple = this.personalMultiple.filter(
        (id) => id !== idPersonal,
      );
    }
  }

  personalMultipleSeleccionado(idPersonal: number): boolean {
    return this.personalMultiple.includes(idPersonal);
  }

  seleccionarTodoPersonal(): void {
    this.personalMultiple =
      this.semana?.personal.map((p) => p.idPersonal) || [];
  }

  quitarTodoPersonal(): void {
    this.personalMultiple = [];
  }

  seleccionarDiasLaborables(): void {
    this.diasMultiple = this.diasLaborablesMultiple.map((dia) =>
      this.fechaISO(dia.fecha),
    );
  }

  seleccionarDiaMultiple(fecha: string, seleccionado: boolean): void {
    const normalizada = this.fechaISO(fecha);

    if (seleccionado) {
      if (
        !this.diasLaborablesMultiple.some(
          (d) => this.fechaISO(d.fecha) === normalizada,
        )
      ) {
        return;
      }

      if (!this.diasMultiple.includes(normalizada)) {
        this.diasMultiple.push(normalizada);
      }
    } else {
      this.diasMultiple = this.diasMultiple.filter(
        (dia) => dia !== normalizada,
      );
    }
  }

  diaMultipleSeleccionado(fecha: string): boolean {
    return this.diasMultiple.includes(this.fechaISO(fecha));
  }

  quitarTodosDias(): void {
    this.diasMultiple = [];
  }

  // ======================================================
  // RESUMEN DE ASIGNACION MULTIPLE
  // ======================================================

  get resumenAsignacionMultiple(): ResumenMultiple {
    const resultado: ResumenMultiple = {
      total: 0,

      pendientes: [],

      omitidos: [],
    };

    if (!this.semana) {
      return resultado;
    }

    const diasSeleccionados = this.diasLaborablesMultiple.filter((d) =>
      this.diasMultiple.includes(this.fechaISO(d.fecha)),
    );

    const personas = this.semana.personal.filter((p) =>
      this.personalMultiple.includes(p.idPersonal),
    );

    for (const dia of diasSeleccionados) {
      const horario = this.obtenerHorario(dia, this.turnoMultiple);

      for (const persona of personas) {
        resultado.total++;

        let motivo: string | null = null;

        if (dia.personalConLicencia.includes(persona.idPersonal)) {
          motivo = 'Personal de licencia';
        } else if (!dia.personalDisponible.includes(persona.idPersonal)) {
          motivo = 'Personal no disponible';
        } else if (
          dia.asignaciones.some((a) => a.personal === persona.idPersonal)
        ) {
          motivo = 'Ya posee un servicio asignado';
        } else if (
          dia.asignaciones.some(
            (a) => a.personalReemplazado === persona.idPersonal,
          )
        ) {
          motivo = 'Personal registrado como reemplazado';
        } else if (!horario) {
          motivo = 'Horario no configurado o inválido';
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

  // ======================================================
  // APLICAR ASIGNACION MULTIPLE
  // ======================================================

  async aplicarAsignacionMultiple(): Promise<void> {
    if (this.cargando || this.aplicandoMultiple) {
      return;
    }

    this.aplicandoMultiple = true;

    try {
      const resumen = this.resumenAsignacionMultiple;

      if (!resumen.pendientes.length) {
        Swal.fire(
          'Atención',
          'No existen asignaciones válidas para aplicar.',
          'warning',
        );

        return;
      }

      const clave = (r: ResumenMultiple): string =>
        JSON.stringify({
          pendientes: r.pendientes.map((i) => ({
            fecha: this.fechaISO(i.dia.fecha),

            asignacion: i.asignacion,
          })),

          omitidos: r.omitidos,
        });

      const clavePrevia = clave(resumen);

      const confirmacion = await Swal.fire({
        title: '¿Aplicar asignación múltiple?',

        text:
          'Se agregarán ' +
          resumen.pendientes.length +
          ' asignaciones y se omitirán ' +
          resumen.omitidos.length +
          '.',

        icon: 'question',

        showCancelButton: true,

        confirmButtonText: 'Aplicar asignaciones',

        cancelButtonText: 'Cancelar',

        confirmButtonColor: '#198754',
      });

      if (!confirmacion.isConfirmed) {
        return;
      }

      const actualizado = this.resumenAsignacionMultiple;

      if (clave(actualizado) !== clavePrevia) {
        Swal.fire(
          'Atención',
          'Las asignaciones cambiaron. Revise el resumen y vuelva a confirmar.',
          'warning',
        );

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

        'Se agregaron ' +
          actualizado.pendientes.length +
          ' asignaciones y se omitieron ' +
          actualizado.omitidos.length +
          '.',

        'success',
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
    return this.dias.filter((d) => d.tipoDia === 'TURNO' && !d.turnoAnulado)
      .length;
  }

  get totalDiasTurnoAnulado(): number {
    return this.dias.filter((d) => d.turnoAnulado === true).length;
  }

  get totalPersonalConLicencia(): number {
    const ids = new Set<number>();

    this.dias.forEach((d) =>
      d.personalConLicencia.forEach((id) => ids.add(id)),
    );

    return ids.size;
  }

  // ======================================================
  // CAMBIOS SIN GUARDAR
  // ======================================================

  get cambiosPendientes(): boolean {
    return this.dias.some(
      (d) => d.asignaciones.length > 0 || d.tipoDia !== d.tipoDiaOriginal,
    );
  }

  private async confirmarCambiosPendientes(): Promise<boolean> {
    if (!this.cambiosPendientes) {
      return true;
    }

    const confirmacion = await Swal.fire({
      title: 'Cambios sin guardar',

      text: 'Si continúa, perderá las asignaciones realizadas en esta semana.',

      icon: 'warning',

      showCancelButton: true,

      confirmButtonText: 'Continuar',

      cancelButtonText: 'Cancelar',
    });

    return confirmacion.isConfirmed;
  }

  // ======================================================
  // FECHAS SIN DESPLAZAMIENTO DE ZONA HORARIA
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

    if (isNaN(date.getTime())) {
      return '';
    }

    date.setUTCDate(date.getUTCDate() + cantidad);

    return date.toISOString().substring(0, 10);
  }

  esLunes(fecha: string): boolean {
    return new Date(fecha + 'T00:00:00Z').getUTCDay() === 1;
  }

  fechaTexto(fecha: string): string {
    const partes = this.fechaISO(fecha).split('-');

    return partes.length === 3
      ? partes[2] + '/' + partes[1] + '/' + partes[0]
      : '-';
  }

  // ======================================================
  // VOLVER AL PANEL
  // ======================================================

  async back(): Promise<void> {
    if (
      !this.cargando &&
      !this.aplicandoMultiple &&
      (await this.confirmarCambiosPendientes())
    ) {
      this.router.navigate(['/pages/panel_personal']);
    }
  }
}
