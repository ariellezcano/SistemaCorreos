import { Component, OnInit } from '@angular/core';

import { Router } from '@angular/router';

import { firstValueFrom } from 'rxjs';

import Swal from 'sweetalert2';

import { Utils } from 'src/app/utils/utils';

import { GrupoTurno } from 'src/app/modelos/componentes/grupoTurno';

import { RotacionTurno } from 'src/app/modelos/componentes/rotacionTurno';

import { GenerarRotacionTurno } from 'src/app/modelos/componentes/generarRotacionTurno';

import { ResultadoRotacionTurno } from 'src/app/modelos/componentes/resultadoRotacionTurno';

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

  ultimaRotacion: RotacionTurno | null = null;

  previsualizacion: ResultadoRotacionTurno | null = null;

  solicitudPrevisualizada: GenerarRotacionTurno | null = null;

  item: GenerarRotacionTurno = new GenerarRotacionTurno();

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
