import { Component, OnInit } from '@angular/core';

import { Router } from '@angular/router';

import { firstValueFrom } from 'rxjs';

import Swal from 'sweetalert2';

import { Utils } from 'src/app/utils/utils';

import { GrupoTurno } from 'src/app/modelos/componentes/grupoTurno';

import { RotacionTurno } from 'src/app/modelos/componentes/rotacionTurno';

import { GenerarRotacionTurno } from 'src/app/modelos/componentes/generarRotacionTurno';

import { ResultadoRotacionTurno } from 'src/app/modelos/componentes/resultadoRotacionTurno';

import { GestionRotacionTurno } from 'src/app/modelos/componentes/gestionRotacionTurno';

import {
  ReprogramarRotacionTurno,
  ResultadoReprogramacionTurno
} from 'src/app/modelos/componentes/reprogramarRotacionTurno';

import { HistorialRotacionTurno } from 'src/app/modelos/componentes/historialRotacionTurno';

import { GrupoTurnoService } from 'src/app/services/componentes/grupo-turno.service';

import { RotacionTurnoService } from 'src/app/services/componentes/rotacion-turno.service';

@Component({
  selector: 'app-abm-rotacion-turno',

  templateUrl: './abm-rotacion-turno.component.html',

  styleUrls: ['./abm-rotacion-turno.component.scss'],
})
export class AbmRotacionTurnoComponent implements OnInit {
  rol: string = '';

  cargando: boolean = false;

  contextoCargado: boolean = false;

  grupos: GrupoTurno[] = [];

  items: RotacionTurno[] = [];

  gestionAbierta: boolean = false;

  historialSeleccionado: RotacionTurno | null = null;

  historial: HistorialRotacionTurno[] = [];

  ultimaRotacion: RotacionTurno | null = null;

  previsualizacion: ResultadoRotacionTurno | null = null;

  solicitudPrevisualizada: GenerarRotacionTurno | null = null;

  item: GenerarRotacionTurno = new GenerarRotacionTurno();

  // REPROGRAMACION POR FECHAS

  reprogramacionAbierta = false;

  origenAdelantar: RotacionTurno | null = null;

  reprogramacion = new ReprogramarRotacionTurno();

  vistaReprogramacion: ResultadoReprogramacionTurno | null = null;

  solicitudReprogramacion: ReprogramarRotacionTurno | null = null;

  cantidadSemanas: number = 1;

  feriadosSeparables: string[] = [];

  fechaConsultaDesde: string = '';

  fechaConsultaHasta: string = '';

  constructor(
    private wsdl: RotacionTurnoService,

    private grupoService: GrupoTurnoService,

    private router: Router,
  ) {}

  // ======================================================
  // INICIALIZACION
  // ======================================================

  ngOnInit(): void {
    try {
      const personal = JSON.parse(Utils.getSession('personal') || '{}');

      this.rol = String(personal.rol || '').toUpperCase();
    } catch {
      this.rol = '';
    }

    this.item.fechaDesde = this.obtenerLunesActual();

    this.fechaConsultaDesde = this.item.fechaDesde;

    this.fechaConsultaHasta = this.sumarDias(this.fechaConsultaDesde, 6);

    this.inicializar();
  }

  // ======================================================
  // CARGAR DATOS INICIALES
  // ======================================================

  async inicializar(): Promise<void> {
    if (this.cargando) {
      return;
    }

    this.cargando = true;

    try {
      this.cerrarHistorial();

      await this.cargarContexto();

      await this.cargarRotaciones();
    } catch (error: any) {
      this.mostrarError(
        error,
        'No fue posible cargar la programación de turnos.',
      );
    } finally {
      this.cargando = false;
    }
  }

  // ======================================================
  // OBTENER GRUPOS Y ULTIMA ROTACION
  // ======================================================

  private async cargarContexto(): Promise<void> {
    this.contextoCargado = false;
    this.invalidarReprogramacion();

    const [gruposResponse, ultimaResponse] = await Promise.all([
      firstValueFrom(this.grupoService.getList(false)),

      firstValueFrom(this.wsdl.getUltima()),
    ]);

    const gruposResult = this.normalizarRespuesta(gruposResponse);

    const ultimaResult = this.normalizarRespuesta(ultimaResponse);

    if (
      gruposResult &&
      gruposResult.code !== '200' &&
      gruposResult.code !== '204'
    ) {
      throw new Error(
        gruposResult.message || 'No fue posible obtener los grupos.',
      );
    }

    if (
      ultimaResult &&
      ultimaResult.code !== '200' &&
      ultimaResult.code !== '204'
    ) {
      throw new Error(
        ultimaResult.message || 'No fue posible obtener la última rotación.',
      );
    }

    this.grupos = (gruposResult?.data || [])
      .filter((grupo: GrupoTurno) => grupo.activo)
      .sort((a: GrupoTurno, b: GrupoTurno) => a.orden - b.orden);

    this.ultimaRotacion = ultimaResult?.dato || null;

    this.item.grupoInicial = null;

    this.item.separarFeriados = [];

    this.feriadosSeparables = [];

    this.invalidarPrevisualizacion();

    if (this.ultimaRotacion) {
      this.item.fechaDesde = this.sumarDias(
        this.fechaISO(this.ultimaRotacion.fechaHasta),

        1,
      );
    } else {
      this.item.fechaDesde = this.obtenerLunesActual();
    }

    this.contextoCargado = true;
  }

  // ======================================================
  // CAMBIOS EN LA CONFIGURACION
  // ======================================================

  cambiarFechaDesde(fecha: string): void {
    this.item.fechaDesde = fecha;

    this.reiniciarFeriadosSeparados();
  }

  cambiarCantidadSemanas(cantidad: number): void {
    this.cantidadSemanas = Number(cantidad);

    this.reiniciarFeriadosSeparados();
  }

  cambiarGrupoInicial(grupo: number | null): void {
    this.item.grupoInicial = grupo;

    this.invalidarPrevisualizacion();
  }

  cambiarAgrupacion(agrupar: boolean): void {
    this.item.agruparFeriados = agrupar;

    this.reiniciarFeriadosSeparados();
  }

  private reiniciarFeriadosSeparados(): void {
    this.item.separarFeriados = [];

    this.feriadosSeparables = [];

    this.invalidarPrevisualizacion();
  }

  private invalidarPrevisualizacion(): void {
    this.previsualizacion = null;

    this.solicitudPrevisualizada = null;

    this.item.tokenPrevisualizacion = null;
  }

  // ======================================================
  // CALCULAR FECHA DE FINALIZACION
  // ======================================================

  get fechaHastaCalculada(): string {
    if (
      !this.item.fechaDesde ||
      !Number.isInteger(this.cantidadSemanas) ||
      this.cantidadSemanas < 1 ||
      this.cantidadSemanas > 52
    ) {
      return '';
    }

    return this.sumarDias(
      this.item.fechaDesde,

      this.cantidadSemanas * 7 - 1,
    );
  }

  // ======================================================
  // VALIDAR GENERACION
  // ======================================================

  get formularioValido(): boolean {
    return (
      this.contextoCargado &&
      this.grupos.length > 0 &&
      !!this.item.fechaDesde &&
      !!this.fechaHastaCalculada &&
      this.esLunes(this.item.fechaDesde) &&
      (!!this.ultimaRotacion ||
        this.grupos.some(
          (grupo) => grupo.idGrupoTurno === this.item.grupoInicial,
        ))
    );
  }

  // ======================================================
  // PREVISUALIZAR
  // ======================================================

  async previsualizar(): Promise<void> {
    if (!this.formularioValido || this.cargando) {
      return;
    }

    this.cargando = true;

    this.invalidarPrevisualizacion();
    this.invalidarReprogramacion();

    try {
      const solicitud: GenerarRotacionTurno = {
        fechaDesde: this.item.fechaDesde,

        fechaHasta: this.fechaHastaCalculada,

        grupoInicial: this.ultimaRotacion ? null : this.item.grupoInicial,

        agruparFeriados: this.item.agruparFeriados,

        separarFeriados: [...this.item.separarFeriados],

        tokenPrevisualizacion: null,
      };

      const response = await firstValueFrom(this.wsdl.previsualizar(solicitud));

      const result = this.normalizarRespuesta(response);

      if (
        result?.code !== '200' ||
        !result.dato ||
        !result.dato.tokenPrevisualizacion
      ) {
        Swal.fire(
          'Atención',
          result?.message || 'No se pudo generar la vista previa.',
          'warning',
        );

        return;
      }

      this.previsualizacion = result.dato;

      this.solicitudPrevisualizada = {
        ...solicitud,

        tokenPrevisualizacion: result.dato.tokenPrevisualizacion,
      };

      this.detectarFeriadosSeparables();
    } catch (error: any) {
      this.mostrarError(error, 'No fue posible previsualizar la rotación.');
    } finally {
      this.cargando = false;
    }
  }

  // ======================================================
  // DETECTAR FERIADOS CONSECUTIVOS
  // ======================================================

  private detectarFeriadosSeparables(): void {
    if (!this.previsualizacion || !this.item.agruparFeriados) {
      this.feriadosSeparables = [];

      return;
    }

    const fechas = new Set<string>();

    for (const rotacion of this.previsualizacion.rotaciones) {
      if (rotacion.tipoRotacion !== 'FERIADO') {
        continue;
      }

      let fecha = this.fechaISO(rotacion.fechaDesde);

      const hasta = this.fechaISO(rotacion.fechaHasta);

      while (fecha && fecha <= hasta) {
        fechas.add(fecha);

        fecha = this.sumarDias(fecha, 1);
      }
    }

    this.feriadosSeparables = Array.from(fechas)

      .sort()

      .filter((fecha) => fechas.has(this.sumarDias(fecha, -1)));
  }

  // ======================================================
  // SEPARAR FERIADO DEL BLOQUE ANTERIOR
  // ======================================================

  separarFeriado(fecha: string, separar: boolean): void {
    if (separar) {
      if (!this.item.separarFeriados.includes(fecha)) {
        this.item.separarFeriados.push(fecha);
      }
    } else {
      this.item.separarFeriados = this.item.separarFeriados.filter(
        (item) => item !== fecha,
      );
    }

    this.invalidarPrevisualizacion();
  }

  feriadoSeparado(fecha: string): boolean {
    return this.item.separarFeriados.includes(fecha);
  }

  // ======================================================
  // CONFIRMAR Y GUARDAR ROTACION
  // ======================================================

  async guardar(): Promise<void> {
    if (
      !this.puedeGuardar() ||
      !this.solicitudPrevisualizada ||
      !this.previsualizacion ||
      this.cargando
    ) {
      return;
    }

    const solicitud: GenerarRotacionTurno = {
      ...this.solicitudPrevisualizada,

      separarFeriados: [...this.solicitudPrevisualizada.separarFeriados],
    };

    this.cargando = true;

    try {
      const confirmacion = await Swal.fire({
        title: '¿Confirmar programación?',

        text:
          'Se registrarán ' +
          this.previsualizacion.totalBloques +
          ' bloques de turno.',

        icon: 'question',

        showCancelButton: true,

        confirmButtonText: 'Confirmar rotación',

        cancelButtonText: 'Cancelar',

        confirmButtonColor: '#198754',

        cancelButtonColor: '#6c757d',
      });

      if (!confirmacion.isConfirmed) {
        return;
      }

      const response = await firstValueFrom(this.wsdl.generar(solicitud));

      const result = this.normalizarRespuesta(response);

      if (result?.code !== '201') {
        this.invalidarPrevisualizacion();

        Swal.fire(
          'Atención',
          result?.message || 'No fue posible guardar la rotación.',
          'warning',
        );

        return;
      }

      this.invalidarPrevisualizacion();

      this.cerrarHistorial();

      this.fechaConsultaDesde = solicitud.fechaDesde;

      this.fechaConsultaHasta = solicitud.fechaHasta;

      await Swal.fire({
        icon: 'success',

        title: 'Rotación registrada',

        text: 'La programación se guardó correctamente.',

        confirmButtonColor: '#0d6efd',
      });

      try {
        await this.cargarContexto();

        await this.cargarRotaciones();
      } catch {
        this.contextoCargado = false;

        Swal.fire(
          'Programación guardada',
          'No se pudo actualizar la pantalla. Presione Actualizar datos.',
          'warning',
        );
      }
    } catch (error: any) {
      this.invalidarPrevisualizacion();

      this.mostrarError(error, 'No fue posible confirmar la programación.');
    } finally {
      this.cargando = false;
    }
  }

  // ======================================================
  // REPROGRAMACION POR FECHAS
  // ======================================================

  abrirReprogramacion(rotacion: RotacionTurno): void {
    if (!this.puedeGuardar() || this.cargando ||
        this.gestionAbierta || !this.contextoCargado ||
        !rotacion.activo || rotacion.rotacionAdelantada ||
        rotacion.idRotacionTurno <= 0) return;

    this.origenAdelantar = rotacion;
    this.reprogramacion = new ReprogramarRotacionTurno();
    this.reprogramacion.idRotacionOrigen = rotacion.idRotacionTurno;
    const diaAnterior = this.sumarDias(this.fechaISO(rotacion.fechaDesde), -1);
    this.reprogramacion.fechaDesde = diaAnterior;
    this.reprogramacion.fechaHasta = diaAnterior;
    this.reprogramacionAbierta = true;

    this.invalidarReprogramacion();
    this.invalidarPrevisualizacion();

    setTimeout(() => {
      document.getElementById('reprogramacion-fechas')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
  }

  abrirBloqueExcepcional(): void {
    if (!this.puedeGuardar() || this.cargando || this.gestionAbierta ||
        !this.contextoCargado) return;

    if (!this.ultimaRotacion) {
      Swal.fire('Atención',
        'Genere primero la rotación habitual de la semana. Luego agregue el bloque excepcional.',
        'warning');
      return;
    }

    this.origenAdelantar = null;
    this.reprogramacion = new ReprogramarRotacionTurno();
    this.reprogramacion.agregarBloque = true;
    this.reprogramacion.fechaDesde = this.fechaConsultaDesde;
    this.reprogramacion.fechaHasta = this.fechaConsultaDesde;
    this.reprogramacionAbierta = true;
    this.invalidarReprogramacion();
    this.invalidarPrevisualizacion();
    setTimeout(() => {
      document.getElementById('reprogramacion-fechas')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
  }

  sumarDiasAdelantamiento(fecha: string): string {
    return this.sumarDias(this.fechaISO(fecha), -1);
  }

  cerrarReprogramacion(): void {
    if (this.cargando) return;
    this.reprogramacionAbierta = false;
    this.origenAdelantar = null;
    this.invalidarReprogramacion();
  }

  invalidarReprogramacion(): void {
    this.vistaReprogramacion = null;
    this.solicitudReprogramacion = null;
    this.reprogramacion.tokenPrevisualizacion = null;
  }

  get reprogramacionValida(): boolean {
    const r = this.reprogramacion;
    const origen = this.origenAdelantar;
    const desde = Date.parse(r.fechaDesde);
    const hasta = Date.parse(r.fechaHasta);
    return this.puedeGuardar() &&
      this.contextoCargado &&
      (r.agregarBloque
        ? !!this.ultimaRotacion && r.idRotacionOrigen === 0 &&
          r.fechaHasta <= this.fechaISO(this.ultimaRotacion.fechaHasta)
        : !!origen && !origen.rotacionAdelantada &&
          r.idRotacionOrigen === origen.idRotacionTurno &&
          r.fechaHasta < this.fechaISO(origen.fechaDesde)) &&
      Number.isFinite(desde) &&
      Number.isFinite(hasta) &&
      hasta >= desde &&
      (hasta - desde) / 86400000 < 364 &&
      !!r.motivo.trim() &&
      r.motivo.trim().length <= 500;
  }

  async previsualizarReprogramacion(): Promise<void> {
    if (!this.reprogramacionValida || this.cargando) return;

    this.cargando = true;
    this.invalidarPrevisualizacion();
    this.invalidarReprogramacion();

    try {
      const solicitud: ReprogramarRotacionTurno = {
        ...this.reprogramacion,
        motivo: this.reprogramacion.motivo.trim(),
        tokenPrevisualizacion: null
      };

      const response = await firstValueFrom(
        this.wsdl.previsualizarReprogramacion(solicitud)
      );

      const result = this.normalizarRespuesta(response);

      if (result?.code !== '200' ||
          !result.dato || !result.dato.tokenPrevisualizacion) {
        await Swal.fire(
          'Atención',
          result?.message || 'No fue posible preparar la reprogramación.',
          'warning'
        );
        return;
      }

      this.vistaReprogramacion = result.dato;
      this.solicitudReprogramacion = {
        ...solicitud,
        tokenPrevisualizacion: result.dato.tokenPrevisualizacion
      };
    } catch (error: any) {
      this.mostrarError(error, 'No fue posible previsualizar la reprogramación.');
    } finally {
      this.cargando = false;
    }
  }

  async confirmarReprogramacion(): Promise<void> {
    if (this.cargando || !this.puedeGuardar() ||
        !this.vistaReprogramacion || !this.solicitudReprogramacion) return;

    const solicitud = { ...this.solicitudReprogramacion };
    const preview = this.vistaReprogramacion;

    this.cargando = true;
    try {
      const confirmacion = await Swal.fire({
        title: solicitud.agregarBloque ? '¿Agregar bloque excepcional?' : '¿Confirmar adelantamiento?',
        text: (solicitud.agregarBloque
          ? 'Se agregará un nuevo bloque de ' + preview.nueva.nombreGrupo +
            '. Se mantendrán las fechas de los turnos ya registrados. '
          : 'El turno de ' + preview.nueva.nombreGrupo +
            ' se adelantará a las fechas elegidas. El original quedará anulado sin consumir otra posición. ') +
          (preview.cambiosPosteriores.length
            ? 'Se recalcularán ' + preview.cambiosPosteriores.length + ' grupos posteriores.'
            : 'Los grupos posteriores se mantienen.'),
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Confirmar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#198754'
      });

      if (!confirmacion.isConfirmed) return;

      const response = await firstValueFrom(
        this.wsdl.reprogramar(solicitud)
      );
      const result = this.normalizarRespuesta(response);

      this.invalidarReprogramacion();

      if (result?.code !== '201') {
        await Swal.fire(
          'Atención',
          result?.message || 'No fue posible registrar la reprogramación.',
          'warning'
        );
        return;
      }

      this.reprogramacionAbierta = false;
      this.origenAdelantar = null;
      this.fechaConsultaDesde = solicitud.fechaDesde;
      const hastaOriginal = solicitud.agregarBloque
        ? (preview.cambiosPosteriores.length
          ? this.fechaISO(preview.cambiosPosteriores[preview.cambiosPosteriores.length - 1].nueva.fechaHasta)
          : solicitud.fechaHasta)
        : this.fechaISO(preview.origen.fechaHasta);
      this.fechaConsultaHasta =
        (Date.parse(hastaOriginal) - Date.parse(solicitud.fechaDesde)) / 86400000 <= 366
          ? hastaOriginal
          : this.sumarDias(solicitud.fechaDesde, 366);
      this.cerrarHistorial();

      await Swal.fire(
        'Reprogramación registrada',
        result.message || 'Se registraron los cambios correctamente.',
        'success'
      );

      try {
        await this.cargarContexto();
        await this.cargarRotaciones();
      } catch {
        this.contextoCargado = false;
        await Swal.fire(
          'Reprogramación guardada',
          'No se pudo actualizar la pantalla. Presione Actualizar datos.',
          'warning'
        );
      }
    } catch (error: any) {
      this.invalidarReprogramacion();
      this.mostrarError(error, 'No fue posible confirmar la reprogramación.');
    } finally {
      this.cargando = false;
    }
  }

  // ======================================================
  // CONSULTAR ROTACIONES GUARDADAS
  // ======================================================

  async listar(): Promise<void> {
    if (this.cargando) {
      return;
    }

    if (
      !this.fechaConsultaDesde ||
      !this.fechaConsultaHasta ||
      this.fechaConsultaDesde > this.fechaConsultaHasta
    ) {
      Swal.fire('Atención', 'Seleccione un período válido.', 'warning');

      return;
    }

    const diferencia =
      (Date.parse(this.fechaConsultaHasta) -
        Date.parse(this.fechaConsultaDesde)) /
      86400000;

    if (diferencia > 366) {
      Swal.fire(
        'Atención',
        'El período de consulta no puede superar los 366 días de diferencia.',
        'warning',
      );

      return;
    }

    this.cargando = true;

    try {
      this.cerrarHistorial();
      await this.cargarRotaciones();
    } catch (error: any) {
      this.mostrarError(error, 'No fue posible consultar las rotaciones.');
    } finally {
      this.cargando = false;
    }
  }

  private async cargarRotaciones(): Promise<void> {
    const response = await firstValueFrom(
      this.wsdl.getList(
        this.fechaConsultaDesde,

        this.fechaConsultaHasta,

        false,
      ),
    );

    const result = this.normalizarRespuesta(response);

    if (!result || result.code === '204') {
      this.items = [];

      return;
    }

    if (result.code !== '200') {
      throw new Error(result.message || 'Error al consultar las rotaciones.');
    }

    this.items = (result.data || []).sort(
      (a: RotacionTurno, b: RotacionTurno) =>
        a.fechaDesde.localeCompare(b.fechaDesde),
    );
  }

  // ======================================================
  // ADMINISTRACION DE ROTACIONES
  // ======================================================

  async anularRotacion(rotacion: RotacionTurno): Promise<void> {
    await this.gestionarRotacion(rotacion, 'ANULACION');
  }

  async restablecerRotacion(rotacion: RotacionTurno): Promise<void> {
    await this.gestionarRotacion(rotacion, 'RESTABLECIMIENTO');
  }

  private async gestionarRotacion(
    rotacion: RotacionTurno,
    accion: 'ANULACION' | 'RESTABLECIMIENTO'
  ): Promise<void> {
    if (!this.puedeGuardar() || this.cargando || this.gestionAbierta ||
        !this.contextoCargado || !rotacion.activo ||
        rotacion.rotacionAdelantada || rotacion.idRotacionTurno <= 0) return;

    const esAnulacion = accion === 'ANULACION';
    if ((esAnulacion && rotacion.anulada) ||
        (!esAnulacion && !rotacion.anulada)) return;

    const titulo = esAnulacion ? 'Anular turno' : 'Restablecer turno';
    this.gestionAbierta = true;

    try {
      const confirmacion = await Swal.fire({
        title: titulo,
        icon: esAnulacion ? 'warning' : 'question',
        text: esAnulacion
          ? 'El grupo conserva su posición reservada hasta que se adelante o restablezca el turno.'
          : 'Se restablecerá el turno con el mismo grupo original.',
        input: 'textarea',
        inputLabel: 'Motivo de la modificación',
        inputPlaceholder: 'Ingrese el motivo de la directiva',
        inputAttributes: { maxlength: '500' },
        showCancelButton: true,
        confirmButtonText: titulo,
        cancelButtonText: 'Cancelar',
        confirmButtonColor: esAnulacion ? '#dc3545' : '#0d6efd',
        inputValidator: value => {
          return !value || !String(value).trim() || String(value).trim().length > 500
            ? 'Ingrese un motivo válido de hasta 500 caracteres.'
            : null;
        }
      });

      if (!confirmacion.isConfirmed || !confirmacion.value) return;

      const solicitud = new GestionRotacionTurno();
      solicitud.motivo = String(confirmacion.value).trim();
      solicitud.consumeRotacion = true;
      solicitud.recalcularSecuencia = false;

      this.cargando = true;

      const response = await firstValueFrom(
        esAnulacion
          ? this.wsdl.anular(rotacion.idRotacionTurno, solicitud)
          : this.wsdl.restablecer(rotacion.idRotacionTurno, solicitud)
      );

      const result = this.normalizarRespuesta(response);
      if (result?.code !== '200') {
        await Swal.fire('Atención',
          result?.message || 'No fue posible modificar el turno.', 'warning');
        return;
      }

      this.invalidarPrevisualizacion();
      this.invalidarReprogramacion();
      this.reprogramacionAbierta = false;
      this.origenAdelantar = null;
      this.cerrarHistorial();

      try {
        await this.cargarContexto();
        await this.cargarRotaciones();
      } catch {
        this.contextoCargado = false;
        await Swal.fire('Modificación registrada',
          'No se pudo actualizar la pantalla. Presione Actualizar datos.', 'warning');
        return;
      }

      await Swal.fire('Modificación registrada',
        result.message || 'El turno se actualizó correctamente.', 'success');
    } catch (error: any) {
      this.mostrarError(error, 'No fue posible modificar el turno.');
    } finally {
      this.cargando = false;
      this.gestionAbierta = false;
    }
  }

  // ======================================================
  // HISTORIAL DE MODIFICACIONES
  // ======================================================

  async verHistorial(rotacion: RotacionTurno): Promise<void> {

    if (this.cargando || this.gestionAbierta || rotacion.idRotacionTurno <= 0) {
      return;
    }

    this.cerrarHistorial();
    this.cargando = true;

    try {
      const response = await firstValueFrom(
        this.wsdl.getHistorial(rotacion.idRotacionTurno)
      );

      const result = this.normalizarRespuesta(response);

      if (result?.code !== '200' && result?.code !== '204') {
        await Swal.fire(
          'Atención',
          result?.message || 'No fue posible obtener el historial.',
          'warning'
        );
        return;
      }

      this.historial = result?.data || [];
      this.historialSeleccionado = rotacion;

      setTimeout(() => {
        document.getElementById('historial-rotacion')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 0);

    } catch (error: any) {
      this.mostrarError(error, 'No fue posible consultar el historial.');
    } finally {
      this.cargando = false;
    }
  }

  cerrarHistorial(): void {
    this.historialSeleccionado = null;
    this.historial = [];
  }

  descripcionAccion(accion: string): string {
    switch (accion) {
      case 'ANULACION': return 'Anulación';
      case 'RESTABLECIMIENTO': return 'Restablecimiento';
      case 'CAMBIO_GRUPO': return 'Cambio de grupo';
      case 'REPROGRAMACION': return 'Reprogramación';
      default: return accion;
    }
  }

  // ======================================================
  // MANEJO DE FECHAS
  // ======================================================

  private obtenerLunesActual(): string {
    const fecha = new Date();

    const anio = fecha.getFullYear();

    const mes = String(fecha.getMonth() + 1).padStart(2, '0');

    const dia = String(fecha.getDate()).padStart(2, '0');

    const fechaActual = `${anio}-${mes}-${dia}`;

    const diferencia = (fecha.getDay() + 6) % 7;

    return this.sumarDias(fechaActual, -diferencia);
  }

  fechaISO(fecha: string | null): string {
    return fecha ? String(fecha).substring(0, 10) : '';
  }

  private sumarDias(fecha: string, cantidad: number): string {
    if (!fecha) {
      return '';
    }

    const date = new Date(this.fechaISO(fecha) + 'T00:00:00Z');

    if (isNaN(date.getTime())) {
      return '';
    }

    date.setUTCDate(date.getUTCDate() + cantidad);

    return date.toISOString().substring(0, 10);
  }

  esLunes(fecha: string): boolean {
    if (!fecha) {
      return false;
    }

    return new Date(fecha + 'T00:00:00Z').getUTCDay() === 1;
  }

  fechaTexto(fecha: string | null): string {
    const valor = this.fechaISO(fecha);

    if (!valor) {
      return '-';
    }

    const [anio, mes, dia] = valor.split('-');

    return `${dia}/${mes}/${anio}`;
  }

  // ======================================================
  // ETIQUETAS
  // ======================================================

  descripcionTipo(tipo: string): string {
    switch (tipo) {
      case 'FIN_DE_SEMANA':
        return 'Fin de semana';

      case 'FERIADO':
        return 'Feriado';

      case 'COMBINADO':
        return 'Combinado';

      case 'EXCEPCIONAL':
        return 'Excepcional';

      default:
        return tipo;
    }
  }

  // ======================================================
  // PERMISOS
  // ======================================================

  puedeGuardar(): boolean {
    return this.rol === 'DEVELOPER' || this.rol === 'MANAGER';
  }

  // ======================================================
  // MANEJO DE RESPUESTAS
  // ======================================================

  private normalizarRespuesta(data: any): any {
    return typeof data === 'string' ? JSON.parse(data) : data;
  }

  private mostrarError(error: any, mensaje: string): void {
    let respuesta = error?.error;

    if (typeof respuesta === 'string') {
      try {
        respuesta = JSON.parse(respuesta);
      } catch {
        respuesta = null;
      }
    }

    Swal.fire({
      title: 'Error',

      text:
        respuesta?.message ||
        (error instanceof Error ? error.message : null) ||
        mensaje,

      icon: 'error',
    });
  }

  // ======================================================
  // VOLVER
  // ======================================================

  back(): void {
    this.router.navigate(['/pages/panel_personal']);
  }
}
