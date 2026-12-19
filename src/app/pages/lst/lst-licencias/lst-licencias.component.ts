import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import Swal from 'sweetalert2';

import { Licencias } from 'src/app/modelos/componentes/licencias';
import { PersonalDTI } from 'src/app/modelos/componentes/personalDTI';
import { TipoLicencia } from 'src/app/modelos/componentes/tipoLicencia';
import { Results } from 'src/app/modelos/results';

import {
  LicenciasService,
  FiltrosLicencias
} from 'src/app/services/componentes/licencias.service';

import { PersonalDTIService } from 'src/app/services/componentes/personal-dti.service';
import { TipoLicenciaService } from 'src/app/services/componentes/tipo-licencia.service';
import { NavbarService } from 'src/app/services/navbar.service';
import { Utils } from 'src/app/utils/utils';

@Component({
  selector: 'app-lst-licencias',
  templateUrl: './lst-licencias.component.html',
  styleUrls: ['./lst-licencias.component.scss']
})
export class LstLicenciasComponent implements OnInit {

  // ==========================================
  // LISTADO GENERAL
  // ==========================================

  licencias: Licencias[] = [];
  tiposLicencia: TipoLicencia[] = [];

  rol = '';

  busqueda = '';
  anio: number | null = null;
  idTipoLicencia: number | null = null;
  estado = '';

  pagina = 1;
  cantidad = 10;

  totalRegistros = 0;
  totalPaginas = 0;
  paginas: number[] = [];

  cargando = false;
  cargandoTipos = false;
  procesando = false;

  errorListado = '';
  errorTipos = '';

  private solicitudListado = 0;

  private filtrosAplicados: FiltrosLicencias = {};

  // ==========================================
  // SELECTOR DEL PERSONAL
  // ==========================================

  mostrarSelectorPersonal = false;

  personal: PersonalDTI[] = [];

  busquedaPersonal = '';
  paginaPersonal = 1;
  cantidadPersonal = 10;
  totalRegistrosPersonal = 0;
  totalPaginasPersonal = 0;

  cargandoPersonal = false;
  errorPersonal = '';

  private solicitudPersonal = 0;
  private filtroPersonalAplicado = '';

  constructor(
    private wsdl: LicenciasService,
    private personalService: PersonalDTIService,
    private tipoLicenciaService: TipoLicenciaService,
    private navbarService: NavbarService,
    private router: Router
  ) {}

  // ==========================================
  // INICIALIZACION
  // ==========================================

  ngOnInit(): void {

    try {
      const personal = JSON.parse(
        Utils.getSession('personal') || '{}'
      );

      this.rol = personal.rol || '';

    } catch {
      this.rol = '';
    }

    if (!this.puedeOperar()) {
      Swal.fire(
        'Acceso restringido',
        'No posee permisos para administrar licencias.',
        'warning'
      );

      this.router.navigate(['/pages/panel_personal']);

      return;
    }

    this.navbarService.setModo('personal');

    void this.cargarTiposLicencia();
    void this.listar();
  }

  // ==========================================
  // PERMISOS
  // ==========================================

  puedeOperar(): boolean {
    return [
      'DEVELOPER',
      'MANAGER',
      'ADMINISTRADOR'
    ].includes(this.rol);
  }

  // ==========================================
  // LEER RESPUESTA DE LA API
  // ==========================================

  private leerRespuesta<T>(
    respuesta: Results<T> | string
  ): Results<T> {
    return typeof respuesta === 'string'
      ? JSON.parse(respuesta)
      : respuesta;
  }

  private obtenerMensajeError(
    error: any,
    mensajePredeterminado: string
  ): string {

    if (error?.status === 401) {
      return 'La sesión no es válida o ha expirado.';
    }

    if (error?.status === 403) {
      return 'No posee permisos para realizar esta operación.';
    }

    try {
      const resultado =
        typeof error?.error === 'string'
          ? JSON.parse(error.error)
          : error?.error;

      return resultado?.message || mensajePredeterminado;

    } catch {
      return mensajePredeterminado;
    }
  }

  // ==========================================
  // CARGAR TIPOS DE LICENCIAS
  // ==========================================

  async cargarTiposLicencia(): Promise<void> {

    this.cargandoTipos = true;
    this.errorTipos = '';

    try {
      const re = await firstValueFrom(
        this.tipoLicenciaService.getList()
      );

      const result =
        this.leerRespuesta<TipoLicencia>(re);

      if (result.code === '200') {
        this.tiposLicencia = result.data ?? [];
      } else {
        this.tiposLicencia = [];
        this.errorTipos =
          result.message || 'No se pudieron cargar los tipos.';
      }

    } catch (error) {
      console.error(error);

      this.tiposLicencia = [];
      this.errorTipos =
        'No se pudieron cargar los tipos de licencias.';

    } finally {
      this.cargandoTipos = false;
    }
  }

  // ==========================================
  // LISTADO GENERAL
  // ==========================================

  async listar(): Promise<void> {

    if (!this.puedeOperar()) {
      return;
    }

    const solicitud = ++this.solicitudListado;

    this.cargando = true;
    this.errorListado = '';

    try {
      const re = await firstValueFrom(
        this.wsdl.getListGeneral(
          this.pagina,
          this.cantidad,
          this.filtrosAplicados
        )
      );

      if (solicitud !== this.solicitudListado) {
        return;
      }

      const result =
        this.leerRespuesta<Licencias>(re);

      if (result.code !== '200') {
        throw new Error(
          result.message || 'No se pudieron obtener las licencias.'
        );
      }

      this.licencias = result.data ?? [];

      this.totalRegistros =
        result.totalRegistros ?? 0;

      this.totalPaginas =
        result.totalPaginas ?? 0;

      // CORREGIR PAGINA CUANDO DEJA DE EXISTIR

      if (
        this.pagina > this.totalPaginas &&
        this.totalPaginas > 0
      ) {
        this.pagina = this.totalPaginas;

        await this.listar();

        return;
      }

      if (this.totalPaginas === 0) {
        this.pagina = 1;
      }

      this.generarPaginas();

    } catch (error: any) {

      if (solicitud !== this.solicitudListado) {
        return;
      }

      console.error(error);

      this.licencias = [];
      this.totalRegistros = 0;
      this.totalPaginas = 0;
      this.paginas = [];

      this.errorListado =
        this.obtenerMensajeError(
          error,
          'No se pudo obtener el listado de licencias.'
        );

    } finally {

      if (solicitud === this.solicitudListado) {
        this.cargando = false;
      }
    }
  }

  // ==========================================
  // APLICAR FILTROS
  // ==========================================

  buscar(): void {

    if (this.procesando) {
      return;
    }

    if (
      this.anio !== null &&
      (!Number.isInteger(this.anio) || this.anio < 2000)
    ) {
      Swal.fire(
        'Atención',
        'Debe ingresar un año válido.',
        'warning'
      );

      return;
    }

    this.filtrosAplicados = {
      filtro: this.busqueda,
      anio: this.anio,
      idTipoLicencia: this.idTipoLicencia,
      estado: this.estado || null
    };

    this.pagina = 1;

    void this.listar();
  }

  limpiarFiltros(): void {

    if (this.procesando) {
      return;
    }

    this.busqueda = '';
    this.anio = null;
    this.idTipoLicencia = null;
    this.estado = '';

    this.filtrosAplicados = {};
    this.pagina = 1;

    void this.listar();
  }

  cambiarCantidad(): void {

    this.pagina = 1;

    void this.listar();
  }

  // ==========================================
  // PAGINACION
  // ==========================================

  cambiarPagina(pagina: number): void {

    if (
      this.cargando ||
      this.procesando ||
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

    this.paginas = [];

    if (this.totalPaginas === 0) {
      return;
    }

    const inicio = Math.max(
      1,
      Math.min(
        this.pagina - 2,
        this.totalPaginas - 4
      )
    );

    const fin = Math.min(
      this.totalPaginas,
      inicio + 4
    );

    for (let i = inicio; i <= fin; i++) {
      this.paginas.push(i);
    }
  }

  // ==========================================
  // DIAS DISPONIBLES
  // ==========================================

  esLicenciaAnual(licencia: Licencias): boolean {

    const motivo =
      licencia.descripcionMotivoLicencia;

    if (motivo) {
      return motivo.trim().toUpperCase()
        === 'LICENCIA ANUAL';
    }

    return licencia.tipoLicencia === 'ANUAL';
  }

  saldoOrdinario(licencia: Licencias): number {
    return licencia.diasDisponibles ??
      licencia.totalDias - (licencia.diasUtilizados ?? 0);
  }

  saldoViaje(licencia: Licencias): number {

    if (!this.esLicenciaAnual(licencia)) {
      return 0;
    }

    return licencia.diasViajeDisponibles ?? 0;
  }

  saldoTotal(licencia: Licencias): number {

    return this.saldoOrdinario(licencia) +
      this.saldoViaje(licencia);
  }

  // ==========================================
  // CLASES VISUALES
  // ==========================================

  obtenerClaseMotivo(licencia: Licencias): string {

    const motivo = (
      licencia.descripcionMotivoLicencia ??
      licencia.tipoLicencia ??
      ''
    ).trim().toUpperCase();

    switch (motivo) {

      case 'LICENCIA ANUAL':
      case 'ANUAL':
        return 'bg-primary';

      case 'LICENCIA ANUAL DE INVIERNO':
      case 'INVIERNO':
        return 'bg-info text-dark';

      case 'LICENCIA ESPECIAL':
      case 'ESPECIAL':
        return 'badge-especial';

      case 'LICENCIA EXTRAORDINARIA':
      case 'EXTRAORD':
        return 'badge-extraordinaria';

      default:
        return 'bg-secondary';
    }
  }

  obtenerClaseEstado(estado: string | null): string {

    switch (estado) {

      case 'ACTIVA':
        return 'bg-success';

      case 'FINALIZADA':
        return 'bg-secondary';

      case 'ANULADA':
        return 'bg-danger';

      case 'PENDIENTE':
        return 'bg-warning text-dark';

      default:
        return 'bg-secondary';
    }
  }

  // ==========================================
  // SELECTOR DE PERSONAL
  // ==========================================

  nuevaLicencia(): void {

    if (!this.puedeOperar() || this.procesando) {
      return;
    }

    this.mostrarSelectorPersonal = true;

    this.busquedaPersonal = '';
    this.filtroPersonalAplicado = '';
    this.paginaPersonal = 1;

    this.personal = [];
    this.totalRegistrosPersonal = 0;
    this.totalPaginasPersonal = 0;

    void this.listarPersonal();
  }

  async listarPersonal(): Promise<void> {

    if (
      !this.puedeOperar() ||
      !this.mostrarSelectorPersonal
    ) {
      return;
    }

    const solicitud = ++this.solicitudPersonal;

    this.cargandoPersonal = true;
    this.errorPersonal = '';

    try {
      const re = await firstValueFrom(
        this.personalService.getList(
          this.paginaPersonal,
          this.cantidadPersonal,
          this.filtroPersonalAplicado
        )
      );

      if (solicitud !== this.solicitudPersonal) {
        return;
      }

      const result =
        this.leerRespuesta<PersonalDTI>(re);

      if (result.code !== '200') {
        throw new Error(
          result.message ||
          'No se pudo cargar el personal.'
        );
      }

      this.personal = result.data ?? [];

      this.totalRegistrosPersonal =
        result.totalRegistros ?? 0;

      this.totalPaginasPersonal =
        result.totalPaginas ?? 0;

    } catch (error) {

      if (solicitud !== this.solicitudPersonal) {
        return;
      }

      console.error(error);

      this.personal = [];
      this.totalRegistrosPersonal = 0;
      this.totalPaginasPersonal = 0;

      this.errorPersonal =
        this.obtenerMensajeError(
          error,
          'No se pudo obtener el personal de la unidad.'
        );

    } finally {

      if (solicitud === this.solicitudPersonal) {
        this.cargandoPersonal = false;
      }
    }
  }

  buscarPersonal(): void {

    this.filtroPersonalAplicado =
      this.busquedaPersonal.trim();

    this.paginaPersonal = 1;

    void this.listarPersonal();
  }

  cambiarPaginaPersonal(pagina: number): void {

    if (
      this.cargandoPersonal ||
      pagina < 1 ||
      pagina > this.totalPaginasPersonal
    ) {
      return;
    }

    this.paginaPersonal = pagina;

    void this.listarPersonal();
  }

  cerrarSelectorPersonal(): void {

    ++this.solicitudPersonal;

    this.mostrarSelectorPersonal = false;
    this.cargandoPersonal = false;
    this.personal = [];
    this.errorPersonal = '';
  }

  seleccionarPersonal(persona: PersonalDTI): void {

    if (
      !this.puedeOperar() ||
      !persona.activo ||
      persona.idPersonal <= 0
    ) {
      return;
    }

    this.router.navigate(
      ['/pages/abm_licencias', persona.idPersonal],
      {
        queryParams: {
          origen: 'general',
          accion: 'nueva'
        }
      }
    );
  }

  // ==========================================
  // ADMINISTRAR LICENCIAS INDIVIDUALES
  // ==========================================

  administrarLicencias(licencia: Licencias): void {

    if (!this.puedeOperar()) {
      return;
    }

    if (!licencia.personal) {

      Swal.fire(
        'Atención',
        'Esta licencia no tiene un personal asociado.',
        'warning'
      );

      return;
    }

    this.router.navigate(
      ['/pages/abm_licencias', licencia.personal],
      {
        queryParams: {
          origen: 'general'
        }
      }
    );
  }

  // ==========================================
  // VER DETALLE Y FRACCIONAMIENTOS
  // ==========================================

  verDetalle(licencia: Licencias): void {

    if (!this.puedeOperar()) {
      return;
    }

    this.router.navigate(
      ['/pages/abm_detalle_licencias', licencia.idLicencia],
      {
        queryParams: {
          origen: 'general'
        }
      }
    );
  }

  // ==========================================
  // ANULAR LICENCIA
  // ==========================================

  async anularLicencia(
    licencia: Licencias
  ): Promise<void> {

    if (
      !this.puedeOperar() ||
      this.procesando ||
      !licencia.activo
    ) {
      return;
    }

    this.procesando = true;

    try {

      const confirmacion = await Swal.fire({

        title: '¿Anular licencia?',

        text:
          `Se anulará la licencia del año ${licencia.anio} de ` +
          `${licencia.apellidoPersonal || ''}, ` +
          `${licencia.nombrePersonal || ''}.`,

        icon: 'warning',

        showCancelButton: true,

        confirmButtonText: 'Sí, anular',

        cancelButtonText: 'Cancelar',

        confirmButtonColor: '#dc3545',

        cancelButtonColor: '#6c757d'

      });

      if (!confirmacion.isConfirmed) {
        return;
      }

      const re = await firstValueFrom(
        this.wsdl.delete(licencia.idLicencia)
      );

      const result =
        this.leerRespuesta<Licencias>(re);

      if (result.code === '200') {

        if (
          this.licencias.length === 1 &&
          this.pagina > 1
        ) {
          this.pagina--;
        }

        await this.listar();

        Swal.fire({
          icon: 'success',
          title: 'Licencia anulada correctamente',
          timer: 1500,
          showConfirmButton: false
        });

      } else {

        Swal.fire(
          'Atención',
          result.message || 'No se pudo anular la licencia.',
          'warning'
        );
      }

    } catch (error) {

      console.error(error);

      Swal.fire(
        'Error',
        this.obtenerMensajeError(
          error,
          'No se pudo anular la licencia.'
        ),
        'error'
      );

    } finally {
      this.procesando = false;
    }
  }

  // ==========================================
  // VOLVER AL PANEL
  // ==========================================

  volver(): void {

    this.router.navigate([
      '/pages/panel_personal'
    ]);
  }
}