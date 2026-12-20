import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom, Subscription, timer } from 'rxjs';
import { finalize, switchMap } from 'rxjs/operators';
import Swal from 'sweetalert2';
import * as moment from 'moment';

import { DetalleLicencia } from 'src/app/modelos/componentes/detalleLicencia';
import { Licencias } from 'src/app/modelos/componentes/licencias';

import { DetalleLicenciaService } from 'src/app/services/componentes/detalle-licencia.service';
import { LicenciasService } from 'src/app/services/componentes/licencias.service';

@Component({
  selector: 'app-abm-detalle-licencias',
  templateUrl: './abm-detalle-licencias.component.html',
  styleUrls: ['./abm-detalle-licencias.component.scss'],
})
export class AbmDetalleLicenciasComponent implements OnInit, OnDestroy {

  idLicencia = 0;

  licencia: Licencias | null = null;

  detalles: DetalleLicencia[] = [];

  item: DetalleLicencia = new DetalleLicencia();

  mostrarFormulario = false;
  editando = false;
  procesando = false;
  cargandoLicencia = false;
  cargandoDetalles = false;
  listadoValido = false;

  // CALCULO AUTOMATICO DE FECHA

  calculandoFecha = false;

  errorCalculo = '';

  private calculoSub: Subscription | null = null;

  private destruido = false;

  // PAGINACION

  pagina = 1;
  cantidad = 10;

  totalRegistros = 0;
  totalPaginas = 0;

  paginas: number[] = [];

  // VALORES ORIGINALES DURANTE LA EDICION

  private diasOriginales = 0;
  private viajeOriginal = 0;

  constructor(
    private wsdl: DetalleLicenciaService,
    private licenciaService: LicenciasService,
    private router: Router,
    private route: ActivatedRoute,
  ) {}

  // ==========================================
  // INICIALIZACION
  // ==========================================

  ngOnInit(): void {

    const id = Number(
      this.route.snapshot.paramMap.get('id')
    );

    if (!Number.isInteger(id) || id <= 0) {

      Swal.fire(
        'Atención',
        'No se encontró la licencia',
        'warning'
      );

      this.volver();

      return;
    }

    this.idLicencia = id;

    void this.recargar();
  }

  ngOnDestroy(): void {

    this.destruido = true;

    this.cancelarCalculo();
  }

  // ==========================================
  // CONFIGURACION DE LA LICENCIA
  // ==========================================

  get permiteFraccionar(): boolean {

    return (
      this.licencia?.permiteFraccionar ??
      this.licencia?.tipoLicencia === 'ANUAL'
    );
  }

  get esAnual(): boolean {

    const motivo =
      this.licencia?.descripcionMotivoLicencia;

    return motivo
      ? motivo.trim().toUpperCase() === 'LICENCIA ANUAL'
      : this.licencia?.tipoLicencia === 'ANUAL';
  }

  get tipoComputo(): string {

    const tipo = this.licencia?.tipoComputo
      ?.trim()
      .toUpperCase()
      .replace('Á', 'A');

    if (tipo) {
      return tipo;
    }

    // COMPATIBILIDAD CON REGISTROS ANTERIORES

    if (
      this.licencia &&
      this.licencia.motivoLicencia == null
    ) {

      const anterior =
        this.licencia.tipoLicencia?.trim().toUpperCase();

      if (anterior === 'ANUAL') {
        return 'HABILES';
      }

      if (anterior === 'INVIERNO') {
        return 'CORRIDOS';
      }
    }

    return '';
  }

  get computoConocido(): boolean {

    return (
      this.tipoComputo === 'HABILES' ||
      this.tipoComputo === 'CORRIDOS'
    );
  }

  // ==========================================
  // SALDOS DISPONIBLES
  // ==========================================

  get saldoOrdinario(): number {

    if (!this.licencia) {
      return 0;
    }

    return Math.max(
      0,
      this.licencia.totalDias -
      (this.licencia.diasUtilizados ?? 0)
    );
  }

  get saldoViaje(): number {

    if (
      !this.esAnual ||
      !this.licencia?.avisoViaje
    ) {
      return 0;
    }

    return this.licencia.diasViajeDisponibles === 2
      ? 2
      : 0;
  }

  get saldoTotal(): number {

    return this.saldoOrdinario + this.saldoViaje;
  }

  get maximoDiasFormulario(): number {

    return this.saldoOrdinario +
      (this.editando ? this.diasOriginales : 0);
  }

  get puedeUsarViaje(): boolean {

    if (
      !this.esAnual ||
      !this.licencia?.avisoViaje
    ) {
      return false;
    }

    return (
      this.saldoViaje === 2 ||
      (this.editando && this.viajeOriginal === 2)
    );
  }

  get ocupado(): boolean {

    return (
      this.procesando ||
      this.cargandoLicencia ||
      this.cargandoDetalles
    );
  }

  get puedeRegistrar(): boolean {

    return (
      !!this.licencia?.activo &&
      this.listadoValido &&
      !this.ocupado &&
      this.saldoOrdinario > 0 &&
      (
        this.permiteFraccionar ||
        this.totalRegistros === 0
      )
    );
  }

  // ==========================================
  // CARGA DE DATOS
  // ==========================================

  private leerRespuesta(respuesta: any): any {

    return typeof respuesta === 'string'
      ? JSON.parse(respuesta)
      : respuesta;
  }

  async recargar(): Promise<void> {

    await Promise.all([
      this.obtenerLicencia(),
      this.listar()
    ]);
  }

  async obtenerLicencia(): Promise<void> {

    this.cargandoLicencia = true;

    try {

      const re = await firstValueFrom(
        this.licenciaService.getId(this.idLicencia)
      );

      const result = this.leerRespuesta(re);

      if (result.code === '200' && result.dato) {

        this.licencia = Object.assign(
          new Licencias(),
          result.dato
        );

      } else {

        this.licencia = null;

        Swal.fire(
          'Atención',
          result.message,
          'warning'
        );
      }

    } catch (error) {

      console.error(error);

      this.licencia = null;

      Swal.fire(
        'Error',
        'No se pudo obtener la licencia',
        'error'
      );

    } finally {
      this.cargandoLicencia = false;
    }
  }

  // ==========================================
  // LISTAR PERIODOS
  // ==========================================

  async listar(): Promise<void> {

    this.cargandoDetalles = true;

    this.listadoValido = false;

    try {

      const re = await firstValueFrom(
        this.wsdl.getList(
          this.idLicencia,
          this.pagina,
          this.cantidad
        )
      );

      const result = this.leerRespuesta(re);

      if (result.code !== '200') {

        throw new Error(
          result.message || 'Error al listar períodos'
        );
      }

      this.detalles = result.data ?? [];

      this.totalRegistros = result.totalRegistros ?? 0;

      this.totalPaginas = result.totalPaginas ?? 0;

      this.generarPaginas();

      this.listadoValido = true;

    } catch (error) {

      console.error(error);

      this.detalles = [];

      this.totalRegistros = 0;
      this.totalPaginas = 0;

      this.paginas = [];

      Swal.fire(
        'Error',
        'No se pudieron obtener los períodos',
        'error'
      );

    } finally {
      this.cargandoDetalles = false;
    }
  }

  // ==========================================
  // NUEVO PERIODO
  // ==========================================

  nuevo(): void {

    if (
      !this.puedeRegistrar ||
      !this.licencia
    ) {

      Swal.fire(
        'Atención',
        'No hay un período disponible para registrar',
        'warning'
      );

      return;
    }

    this.cancelar();

    this.item.licencia = this.idLicencia;

    this.item.diasSacados =
      this.permiteFraccionar
        ? 0
        : this.licencia.totalDias;

    this.item.diasViaje = 0;

    this.item.estado = 'ACTIVA';

    this.item.activo = true;

    this.mostrarFormulario = true;
  }

  // ==========================================
  // EDITAR PERIODO
  // ==========================================

  async editar(
    detalle: DetalleLicencia
  ): Promise<void> {

    if (
      this.ocupado ||
      !this.licencia?.activo ||
      !this.listadoValido
    ) {
      return;
    }

    this.cancelarCalculo();

    this.procesando = true;

    try {

      const re = await firstValueFrom(
        this.wsdl.getId(detalle.idDetLicencia)
      );

      const result = this.leerRespuesta(re);

      if (result.code !== '200' || !result.dato) {

        Swal.fire(
          'Atención',
          result.message,
          'warning'
        );

        return;
      }

      if (
        result.dato.licencia !== this.idLicencia ||
        !result.dato.activo
      ) {

        Swal.fire(
          'Atención',
          'El período no está disponible',
          'warning'
        );

        return;
      }

      this.item = Object.assign(
        new DetalleLicencia(),
        result.dato
      );

      this.item.fechaNotificacion =
        this.normalizarFecha(
          this.item.fechaNotificacion
        );

      this.item.fechaFinalizacion =
        this.normalizarFecha(
          this.item.fechaFinalizacion
        );

      this.item.diasViaje =
        this.item.diasViaje ?? 0;

      this.diasOriginales = this.item.diasSacados;

      this.viajeOriginal = this.item.diasViaje;

      this.editando = true;

      this.mostrarFormulario = true;

    } catch (error) {

      console.error(error);

      Swal.fire(
        'Error',
        'No se pudo obtener el período',
        'error'
      );

    } finally {

      this.procesando = false;

      if (this.mostrarFormulario) {

        this.calcularFechaFinalizacion();
      }
    }
  }

  // ==========================================
  // CANCELAR
  // ==========================================

  cancelar(): void {

    if (this.procesando) {
      return;
    }

    this.limpiarFormulario();
  }

  private limpiarFormulario(): void {

    this.cancelarCalculo();

    this.errorCalculo = '';

    this.item = new DetalleLicencia();

    this.diasOriginales = 0;
    this.viajeOriginal = 0;

    this.editando = false;

    this.mostrarFormulario = false;
  }

  // ==========================================
  // FECHAS
  // ==========================================

  private normalizarFecha(
    valor: string | null
  ): string | null {

    if (!valor) {
      return null;
    }

    const fecha = moment(
      valor.substring(0, 10),
      'YYYY-MM-DD',
      true
    );

    return fecha.isValid()
      ? fecha.format('YYYY-MM-DD')
      : null;
  }

  formatearFecha(
    valor: string | null
  ): string {

    const fecha = this.normalizarFecha(valor);

    return fecha
      ? moment(fecha, 'YYYY-MM-DD').format('DD/MM/YYYY')
      : '-';
  }

  cambiarFechaNotificacion(
    valor: string
  ): void {

    this.item.fechaNotificacion = valor || null;

    this.calcularFechaFinalizacion();
  }

  cambiarDiasSacados(
    valor: number
  ): void {

    this.item.diasSacados = valor;

    this.calcularFechaFinalizacion();
  }

  cambiarDiasViaje(
    valor: number
  ): void {

    this.item.diasViaje = valor;

    this.calcularFechaFinalizacion();
  }

  // ==========================================
  // CANCELAR CALCULO ANTERIOR
  // ==========================================

  private cancelarCalculo(): void {

    this.calculoSub?.unsubscribe();

    this.calculoSub = null;

    this.calculandoFecha = false;
  }

  // ==========================================
  // CALCULAR FECHA FINALIZACION
  // ==========================================

  calcularFechaFinalizacion(): void {

    if (this.destruido) {
      return;
    }

    this.cancelarCalculo();

    this.item.fechaFinalizacion = null;

    this.errorCalculo = '';

    if (!this.mostrarFormulario) {
      return;
    }

    if (!this.computoConocido) {

      this.errorCalculo =
        'El motivo no tiene un tipo de cómputo válido';

      return;
    }

    const validacion = this.validarDatos();

    if (validacion) {

      if (
        this.item.fechaNotificacion &&
        this.item.diasSacados > 0
      ) {

        this.errorCalculo = validacion;
      }

      return;
    }

    const datos: DetalleLicencia = {

      ...this.item,

      idDetLicencia:
        this.editando ? this.item.idDetLicencia : 0,

      licencia: this.idLicencia,

      fechaFinalizacion: null
    };

    this.calculandoFecha = true;

    this.calculoSub = timer(250)
      .pipe(

        switchMap(
          () => this.wsdl.calcularFechaFinalizacion(datos)
        ),

        finalize(() => {
          this.calculandoFecha = false;
        })

      )
      .subscribe({

        next: (re) => {

          try {

            const result = this.leerRespuesta(re);

            if (
              result.code !== '200' ||
              !result.dato
            ) {

              this.errorCalculo =
                result.message ||
                'No se pudo calcular la fecha';

              return;
            }

            const fecha = this.normalizarFecha(
              result.dato.fechaFinalizacion
            );

            if (!fecha) {

              this.errorCalculo =
                'La API no devolvió una fecha válida';

              return;
            }

            this.item.fechaFinalizacion = fecha;

          } catch {

            this.errorCalculo =
              'La respuesta de la API no es válida';
          }
        },

        error: (error) => {

          console.error(error);

          this.errorCalculo = this.mensajeError(
            error,
            'No se pudo calcular la fecha de finalización'
          );
        }
      });
  }

  // ==========================================
  // VALIDACIONES
  // ==========================================

  private validarDatos(): string | null {

    if (
      !this.licencia?.activo ||
      !this.listadoValido
    ) {
      return 'La licencia no está disponible';
    }

    const dias = this.item.diasSacados;

    if (
      !Number.isInteger(dias) ||
      dias <= 0
    ) {
      return 'Debe ingresar una cantidad entera de días mayor a cero';
    }

    if (
      !this.permiteFraccionar &&
      (
        dias !== this.licencia.totalDias ||
        this.totalRegistros > (this.editando ? 1 : 0)
      )
    ) {
      return 'La licencia debe utilizarse completa en un único período';
    }

    if (dias > this.maximoDiasFormulario) {

      return (
        'Solo dispone de ' +
        this.maximoDiasFormulario +
        ' días ordinarios'
      );
    }

    if (![0, 2].includes(this.item.diasViaje)) {
      return 'Los días de viaje deben ser 0 o 2';
    }

    if (
      this.item.diasViaje === 2 &&
      !this.puedeUsarViaje
    ) {
      return 'Los días de viaje no están disponibles para este período';
    }

    const inicio = moment(
      this.item.fechaNotificacion,
      'YYYY-MM-DD',
      true
    );

    if (
      !inicio.isValid() ||
      inicio.year() < 1900
    ) {
      return 'Debe ingresar una fecha de notificación válida';
    }

    return null;
  }

  private validar(): string | null {

    const error = this.validarDatos();

    if (error) {
      return error;
    }

    if (this.calculandoFecha) {
      return 'Espere a que termine el cálculo';
    }

    if (this.errorCalculo) {
      return this.errorCalculo;
    }

    const inicio = moment(
      this.item.fechaNotificacion,
      'YYYY-MM-DD',
      true
    );

    const fin = moment(
      this.item.fechaFinalizacion,
      'YYYY-MM-DD',
      true
    );

    if (!fin.isValid()) {
      return 'No se ha calculado la fecha de finalización';
    }

    if (fin.isBefore(inicio, 'day')) {
      return 'La finalización no puede ser anterior a la notificación';
    }

    return null;
  }

  // ==========================================
  // GUARDAR PERIODO
  // ==========================================

  async guardar(): Promise<void> {

    if (
      this.ocupado ||
      this.calculandoFecha ||
      !this.mostrarFormulario
    ) {
      return;
    }

    const mensaje = this.validar();

    if (mensaje) {

      Swal.fire(
        'Atención',
        mensaje,
        'warning'
      );

      return;
    }

    this.procesando = true;

    try {

      this.item.licencia = this.idLicencia;

      const re = this.editando

        ? await firstValueFrom(
            this.wsdl.update(
              this.item.idDetLicencia,
              this.item
            )
          )

        : await firstValueFrom(
            this.wsdl.insert(this.item)
          );

      const result = this.leerRespuesta(re);

      if (
        result.code !== '200' &&
        result.code !== '201'
      ) {

        Swal.fire(
          'Atención',
          result.message,
          'warning'
        );

        return;
      }

      const titulo = this.editando
        ? 'Período actualizado correctamente'
        : 'Período registrado correctamente';

      const fechaGuardada = this.normalizarFecha(
        result.dato?.fechaFinalizacion ?? null
      );

      const fechaCambio =
        !!fechaGuardada &&
        fechaGuardada !== this.item.fechaFinalizacion;

      if (!this.editando) {
        this.pagina = 1;
      }

      this.limpiarFormulario();

      await this.recargar();

      await Swal.fire({

        icon: 'success',

        title: titulo,

        text: fechaCambio
          ? 'La API recalculó la fecha al guardar: ' +
            this.formatearFecha(fechaGuardada)
          : undefined,

        timer: fechaCambio ? undefined : 1500,

        showConfirmButton: fechaCambio

      });

    } catch (error: any) {

      console.error(error);

      Swal.fire(
        error?.status === 400
          ? 'Atención'
          : 'Error',

        this.mensajeError(
          error,
          'No se pudo guardar el período'
        ),

        error?.status === 400
          ? 'warning'
          : 'error'
      );

    } finally {
      this.procesando = false;
    }
  }

  // ==========================================
  // ANULAR PERIODO
  // ==========================================

  async anular(
    detalle: DetalleLicencia
  ): Promise<void> {

    if (
      this.ocupado ||
      !this.licencia?.activo ||
      !this.listadoValido
    ) {
      return;
    }

    this.procesando = true;

    try {

      const confirmacion = await Swal.fire({

        title: '¿Anular período?',

        text:
          'Se anulará el registro de ' +
          detalle.diasSacados +
          ' días.',

        icon: 'warning',

        showCancelButton: true,

        confirmButtonText: 'Sí, anular',

        cancelButtonText: 'Cancelar'

      });

      if (!confirmacion.isConfirmed) {
        return;
      }

      const re = await firstValueFrom(
        this.wsdl.delete(detalle.idDetLicencia)
      );

      const result = this.leerRespuesta(re);

      if (result.code !== '200') {

        Swal.fire(
          'Atención',
          result.message,
          'warning'
        );

        return;
      }

      this.limpiarFormulario();

      if (
        this.detalles.length === 1 &&
        this.pagina > 1
      ) {
        this.pagina--;
      }

      await this.recargar();

      await Swal.fire({

        icon: 'success',

        title: 'Período anulado correctamente',

        timer: 1500,

        showConfirmButton: false

      });

    } catch (error) {

      console.error(error);

      Swal.fire(
        'Error',

        this.mensajeError(
          error,
          'No se pudo anular el período'
        ),

        'error'
      );

    } finally {
      this.procesando = false;
    }
  }

  // ==========================================
  // MENSAJES DE ERROR
  // ==========================================

  private mensajeError(
    error: any,
    predeterminado: string
  ): string {

    if (error?.status === 401) {
      return 'La sesión no es válida o ha expirado';
    }

    if (error?.status === 403) {
      return 'No tiene permisos para realizar esta operación';
    }

    try {

      return this.leerRespuesta(
        error?.error
      )?.message ?? predeterminado;

    } catch {
      return predeterminado;
    }
  }

  // ==========================================
  // PAGINACION
  // ==========================================

  cambiarPagina(pagina: number): void {

    if (
      this.ocupado ||
      pagina < 1 ||
      pagina > this.totalPaginas ||
      pagina === this.pagina
    ) {
      return;
    }

    this.pagina = pagina;

    void this.listar();
  }

  generarPaginas(): void {

    this.paginas = Array.from(
      { length: this.totalPaginas },
      (_, i) => i + 1
    );
  }

  // ==========================================
  // VOLVER
  // NUEVA NAVEGACION
  // ==========================================

  volver(): void {

    if (this.procesando) {
      return;
    }

    const origen =
      this.route.snapshot.queryParamMap.get('origen');

    // SI INGRESO DESDE EL LISTADO GENERAL

    if (origen === 'general') {

      this.router.navigate([
        '/pages/lst_licencias'
      ]);

      return;
    }

    // CONSERVAR FUNCIONAMIENTO ANTERIOR

    if (this.licencia?.personal) {

      this.router.navigate([
        '/pages/abm_licencias',
        this.licencia.personal
      ]);

    } else {

      this.router.navigate([
        '/pages/lst_personal_dti'
      ]);
    }
  }
}