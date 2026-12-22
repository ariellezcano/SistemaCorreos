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

  gestionAbierta: boolean = false;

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

  // HISTORIAL

  historialSeleccionado: RotacionTurno | null = null;

  historial: HistorialRotacionTurno[] = [];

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

    return this.sumarDias(this.item.fechaDesde, this.cantidadSemanas * 7 - 1);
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
  // ANULAR ROTACION
  // ======================================================

  async anularRotacion(rotacion: RotacionTurno): Promise<void> {
    await this.gestionarRotacion(rotacion, 'ANULACION');
  }

  // ======================================================
  // RESTABLECER ROTACION
  // ======================================================

  async restablecerRotacion(rotacion: RotacionTurno): Promise<void> {
    await this.gestionarRotacion(rotacion, 'RESTABLECIMIENTO');
  }

  // ======================================================
  // CAMBIAR GRUPO
  // ======================================================

  async cambiarGrupo(rotacion: RotacionTurno): Promise<void> {
    await this.gestionarRotacion(rotacion, 'CAMBIO_GRUPO');
  }

  // ======================================================
  // ADMINISTRACION DE ROTACIONES
  // ======================================================

  private async gestionarRotacion(
    rotacion: RotacionTurno,
    accion: 'ANULACION' | 'RESTABLECIMIENTO' | 'CAMBIO_GRUPO',
  ): Promise<void> {
    if (
      !this.puedeGuardar() ||
      this.cargando ||
      this.gestionAbierta ||
      !this.contextoCargado ||
      !rotacion.activo ||
      rotacion.idRotacionTurno <= 0
    ) {
      return;
    }

    if (
      (accion === 'ANULACION' && rotacion.anulada) ||
      (accion === 'RESTABLECIMIENTO' && !rotacion.anulada)
    ) {
      return;
    }

    const esAnulacion = accion === 'ANULACION';

    const esCambio = accion === 'CAMBIO_GRUPO';

    const gruposDisponibles = this.grupos.filter(
      (grupo) => grupo.activo && grupo.idGrupoTurno !== rotacion.grupoTurno,
    );

    if (esCambio && gruposDisponibles.length === 0) {
      await Swal.fire(
        'Atención',
        'No hay otro grupo activo disponible para la rotación.',
        'warning',
      );

      return;
    }

    const titulo = esAnulacion
      ? 'Anular rotación'
      : esCambio
        ? 'Cambiar grupo designado'
        : 'Restablecer rotación';

    this.gestionAbierta = true;

    try {
      const confirmacion = await Swal.fire({
        title: titulo,

        icon: esAnulacion ? 'warning' : 'question',

        html: `
          <div class="text-start">

            <div class="mb-3">
              <small class="text-muted d-block">
                Período seleccionado
              </small>

              <strong id="gestion-periodo"></strong>

              <small
                id="gestion-grupo-actual"
                class="d-block">
              </small>
            </div>

            ${
              esCambio
                ? `

              <div class="mb-3">

                <label
                  for="gestion-grupo"
                  class="form-label fw-semibold">
                  Nuevo grupo *
                </label>

                <select
                  id="gestion-grupo"
                  class="form-select">

                  <option value="">
                    Seleccione un grupo
                  </option>

                </select>

                <small class="text-muted">
                  Si el turno está anulado, el cambio de
                  grupo no lo restablece.
                </small>

              </div>

            `
                : ''
            }

            <div class="mb-3">

              <label
                for="gestion-motivo"
                class="form-label fw-semibold">

                Motivo de la modificación *

              </label>

              <textarea
                id="gestion-motivo"
                class="form-control"
                rows="3"
                maxlength="500"
                placeholder="Ingrese el motivo">
              </textarea>

            </div>

            ${
              esAnulacion
                ? `

              <div class="border rounded-3 p-3 mb-3">

                <div class="form-check">

                  <input
                    type="checkbox"
                    class="form-check-input"
                    id="gestion-consume"
                    checked
                  />

                  <label
                    class="form-check-label fw-semibold"
                    for="gestion-consume">

                    Consumir la rotación

                  </label>

                </div>

                <small class="text-muted d-block mt-2">
                  Desmarque para que el bloque no consuma
                  una posición.
                </small>

              </div>

            `
                : ''
            }

            <div class="border rounded-3 p-3">

              <div class="form-check">

                <input
                  type="checkbox"
                  class="form-check-input"
                  id="gestion-recalcular"
                />

                <label
                  class="form-check-label fw-semibold"
                  for="gestion-recalcular">

                  Recalcular secuencia posterior

                </label>

              </div>

              <small class="text-muted d-block mt-2">

                Si no se marca, se mantienen los grupos
                posteriores ya programados.

              </small>

            </div>

          </div>
        `,

        showCancelButton: true,

        confirmButtonText: titulo,

        cancelButtonText: 'Cancelar',

        confirmButtonColor: esAnulacion ? '#dc3545' : '#0d6efd',

        cancelButtonColor: '#6c757d',

        focusConfirm: false,

        // CARGAR DATOS DEL FORMULARIO

        didOpen: (popup) => {
          const periodo = popup.querySelector<HTMLElement>('#gestion-periodo');

          const grupoActual = popup.querySelector<HTMLElement>(
            '#gestion-grupo-actual',
          );

          if (periodo) {
            periodo.textContent =
              this.fechaTexto(rotacion.fechaDesde) +
              ' al ' +
              this.fechaTexto(rotacion.fechaHasta);
          }

          if (grupoActual) {
            grupoActual.textContent =
              'Grupo designado: ' + (rotacion.nombreGrupo || 'Sin grupo');
          }

          const combo =
            popup.querySelector<HTMLSelectElement>('#gestion-grupo');

          if (combo) {
            gruposDisponibles.forEach((grupo) => {
              const opcion = document.createElement('option');

              opcion.value = String(grupo.idGrupoTurno);

              opcion.textContent = grupo.nombre + ' - Orden ' + grupo.orden;

              combo.appendChild(opcion);
            });
          }

          popup.querySelector<HTMLTextAreaElement>('#gestion-motivo')?.focus();
        },

        // VALIDAR FORMULARIO

        preConfirm: () => {
          const popup = Swal.getPopup();

          const motivo =
            popup
              ?.querySelector<HTMLTextAreaElement>('#gestion-motivo')
              ?.value.trim() || '';

          if (!motivo || motivo.length > 500) {
            Swal.showValidationMessage(
              'Ingrese un motivo de hasta 500 caracteres.',
            );

            return false;
          }

          const solicitud = new GestionRotacionTurno();

          solicitud.motivo = motivo;

          solicitud.consumeRotacion = esAnulacion
            ? !!popup?.querySelector<HTMLInputElement>('#gestion-consume')
                ?.checked
            : true;

          solicitud.recalcularSecuencia =
            !!popup?.querySelector<HTMLInputElement>('#gestion-recalcular')
              ?.checked;

          if (esCambio) {
            const nuevo = Number(
              popup?.querySelector<HTMLSelectElement>('#gestion-grupo')
                ?.value || 0,
            );

            if (!gruposDisponibles.some((g) => g.idGrupoTurno === nuevo)) {
              Swal.showValidationMessage('Seleccione un nuevo grupo activo.');

              return false;
            }

            solicitud.grupoNuevo = nuevo;
          }

          return solicitud;
        },
      });

      if (!confirmacion.isConfirmed || !confirmacion.value) {
        return;
      }

      const solicitud = confirmacion.value as GestionRotacionTurno;

      this.cargando = true;

      let response;

      // EJECUTAR OPERACION EN EL BACKEND

      switch (accion) {
        case 'ANULACION':
          response = await firstValueFrom(
            this.wsdl.anular(rotacion.idRotacionTurno, solicitud),
          );

          break;

        case 'RESTABLECIMIENTO':
          response = await firstValueFrom(
            this.wsdl.restablecer(rotacion.idRotacionTurno, solicitud),
          );

          break;

        case 'CAMBIO_GRUPO':
          response = await firstValueFrom(
            this.wsdl.cambiarGrupo(rotacion.idRotacionTurno, solicitud),
          );

          break;
      }

      const result = this.normalizarRespuesta(response);

      if (result?.code !== '200') {
        await Swal.fire(
          'Atención',
          result?.message || 'No fue posible completar la modificación.',
          'warning',
        );

        return;
      }

      // INVALIDAR PROGRAMACION ANTERIOR

      this.invalidarPrevisualizacion();

      this.cerrarHistorial();

      this.contextoCargado = false;

      // ACTUALIZAR INFORMACION

      try {
        await this.cargarContexto();

        await this.cargarRotaciones();
      } catch {
        this.contextoCargado = false;

        await Swal.fire(
          'Modificación registrada',
          'La modificación se guardó, pero no se pudo actualizar la pantalla. Presione Actualizar datos.',
          'warning',
        );

        return;
      }

      await Swal.fire({
        icon: 'success',

        title: 'Modificación registrada',

        text: result.message || 'La rotación se actualizó correctamente.',

        confirmButtonColor: '#0d6efd',
      });
    } catch (error: any) {
      this.mostrarError(error, 'No fue posible modificar la rotación.');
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
        this.wsdl.getHistorial(rotacion.idRotacionTurno),
      );

      const result = this.normalizarRespuesta(response);

      if (result?.code !== '200' && result?.code !== '204') {
        await Swal.fire(
          'Atención',
          result?.message || 'No fue posible obtener el historial.',
          'warning',
        );

        return;
      }

      this.historial = result?.data || [];

      this.historialSeleccionado = rotacion;

      setTimeout(() => {
        document.getElementById('historial-rotacion')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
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

  // ======================================================
  // DESCRIPCION DE ACCIONES
  // ======================================================

  descripcionAccion(accion: string): string {
    switch (accion) {
      case 'ANULACION':
        return 'Anulación';

      case 'RESTABLECIMIENTO':
        return 'Restablecimiento';

      case 'CAMBIO_GRUPO':
        return 'Cambio de grupo';

      case 'REPROGRAMACION':
        return 'Reprogramación';

      default:
        return accion;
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
