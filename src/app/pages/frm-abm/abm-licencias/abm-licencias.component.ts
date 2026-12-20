import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import Swal from 'sweetalert2';

import { Licencias } from 'src/app/modelos/componentes/licencias';
import { PersonalDTI } from 'src/app/modelos/componentes/personalDTI';
import { TipoLicencia } from 'src/app/modelos/componentes/tipoLicencia';
import { MotivoLicencia } from 'src/app/modelos/componentes/motivoLicencia';

import { LicenciasService } from 'src/app/services/componentes/licencias.service';
import { PersonalDTIService } from 'src/app/services/componentes/personal-dti.service';
import { TipoLicenciaService } from 'src/app/services/componentes/tipo-licencia.service';
import { MotivoLicenciaService } from 'src/app/services/componentes/motivo-licencia.service';

import { Utils } from 'src/app/utils/utils';

@Component({
  selector: 'app-abm-licencias',
  templateUrl: './abm-licencias.component.html',
  styleUrls: ['./abm-licencias.component.scss'],
})
export class AbmLicenciasComponent implements OnInit {

  personal: PersonalDTI | null = null;

  licencias: Licencias[] = [];

  tiposLicencia: TipoLicencia[] = [];
  motivosLicencia: MotivoLicencia[] = [];

  motivoSeleccionado: MotivoLicencia | null = null;

  idPersonal = 0;
  idTipoSeleccionado: number | null = null;

  busqueda = '';

  pagina = 1;
  cantidad = 10;

  totalRegistros = 0;
  totalPaginas = 0;

  paginas: number[] = [];

  item: Licencias = new Licencias();

  editando = false;
  mostrarFormulario = false;

  cargandoTipos = false;
  cargandoMotivos = false;
  guardando = false;

  private solicitudMotivos = 0;
  private solicitudFormulario = 0;

  // ==========================================
  // NUEVA CONFIGURACION DE NAVEGACION
  // ==========================================

  origenGeneral = false;

  accionDirecta: 'nueva' | 'editar' | null = null;

  cargandoInicial = false;
  errorInicial = '';

  get modoFormularioDirecto(): boolean {
    return this.origenGeneral && this.accionDirecta !== null;
  }

  constructor(
    private wsdl: LicenciasService,
    private personalService: PersonalDTIService,
    private tipoLicenciaService: TipoLicenciaService,
    private motivoLicenciaService: MotivoLicenciaService,
    private router: Router,
    private route: ActivatedRoute,
  ) {}

  // ==========================================
  // INICIALIZACION
  // ==========================================

  ngOnInit(): void {
    void this.inicializar();
  }

  private async inicializar(): Promise<void> {

    const id = Number(
      this.route.snapshot.paramMap.get('id')
    );

    this.origenGeneral =
      this.route.snapshot.queryParamMap.get('origen') === 'general';

    const accion =
      this.route.snapshot.queryParamMap.get('accion');

    if (
      this.origenGeneral &&
      (accion === 'nueva' || accion === 'editar')
    ) {
      this.accionDirecta = accion;
    }

    if (!Number.isInteger(id) || id <= 0) {

      await Swal.fire(
        'Atención',
        'No se encontró el personal.',
        'warning'
      );

      this.volver();
      return;
    }

    this.idPersonal = id;

    // VALIDAR PERMISOS EN EL ACCESO DIRECTO

    if (this.modoFormularioDirecto) {

      let rol = '';

      try {
        const usuario = JSON.parse(
          Utils.getSession('personal') || '{}'
        );

        rol = usuario.rol || '';

      } catch {
        rol = '';
      }

      if (
        !['DEVELOPER', 'MANAGER', 'ADMINISTRADOR'].includes(rol)
      ) {

        await Swal.fire(
          'Acceso restringido',
          'No posee permisos para administrar licencias.',
          'warning'
        );

        this.router.navigate(['/pages/panel_personal']);
        return;
      }
    }

    // FUNCIONAMIENTO ANTERIOR

    if (!this.modoFormularioDirecto) {

      await Promise.all([
        this.obtenerPersonal(),
        this.listar(),
        this.cargarTiposLicencia()
      ]);

      return;
    }

    // APERTURA DIRECTA DEL FORMULARIO

    this.cargandoInicial = true;
    this.errorInicial = '';

    try {

      const [personalCargado, tiposCargados] =
        await Promise.all([
          this.obtenerPersonal(),
          this.cargarTiposLicencia()
        ]);

      if (!personalCargado || !this.personal) {
        this.errorInicial =
          'No se pudo obtener el personal seleccionado.';
        return;
      }

      if (!tiposCargados) {
        this.errorInicial =
          'No se pudieron obtener los tipos de licencias.';
        return;
      }

      // NUEVA LICENCIA

      if (this.accionDirecta === 'nueva') {

        if (!this.personal.activo) {
          this.errorInicial =
            'El personal seleccionado se encuentra inactivo.';
          return;
        }

        this.nuevaLicencia();

        return;
      }

      // EDITAR LICENCIA

      if (this.accionDirecta === 'editar') {

        const idLicencia = Number(
          this.route.snapshot.queryParamMap.get('idLicencia')
        );

        if (
          !Number.isInteger(idLicencia) ||
          idLicencia <= 0
        ) {
          this.errorInicial = 'La licencia seleccionada no es válida.';
          return;
        }

        const cargado = await this.editarLicencia(idLicencia);

        if (!cargado && !this.mostrarFormulario) {
          this.errorInicial =
            'No se pudo abrir la licencia seleccionada.';
        }
      }

    } finally {
      this.cargandoInicial = false;
    }
  }

  // ==========================================
  // LEER RESPUESTA DE LA API
  // ==========================================

  private leerRespuesta(re: any): any {
    return typeof re === 'string' ? JSON.parse(re) : re;
  }

  // ==========================================
  // OBTENER PERSONAL
  // ==========================================

  async obtenerPersonal(): Promise<boolean> {

    try {

      const re = await firstValueFrom(
        this.personalService.getId(this.idPersonal)
      );

      const result = this.leerRespuesta(re);

      if (result.code === '200' && result.dato) {
        this.personal = result.dato;
        return true;
      }

      this.personal = null;

      Swal.fire(
        'Atención',
        result.message || 'No se encontró el personal.',
        'warning'
      );

      return false;

    } catch (error) {

      console.error(error);

      this.personal = null;

      Swal.fire(
        'Error',
        'No se pudo obtener el personal.',
        'error'
      );

      return false;
    }
  }

  // ==========================================
  // TIPOS DE LICENCIA
  // ==========================================

  async cargarTiposLicencia(): Promise<boolean> {

    this.cargandoTipos = true;

    try {

      const re = await firstValueFrom(
        this.tipoLicenciaService.getList()
      );

      const result = this.leerRespuesta(re);

      if (result.code === '200') {

        this.tiposLicencia = result.data ?? [];

        return true;
      }

      this.tiposLicencia = [];

      Swal.fire(
        'Atención',
        result.message,
        'warning'
      );

      return false;

    } catch (error) {

      console.error(error);

      this.tiposLicencia = [];

      Swal.fire(
        'Error',
        'No se pudieron obtener los tipos de licencias.',
        'error'
      );

      return false;

    } finally {
      this.cargandoTipos = false;
    }
  }

  // ==========================================
  // MOTIVOS POR TIPO
  // ==========================================

  async cargarMotivosLicencia(
    idTipoLicencia: number
  ): Promise<boolean> {

    const solicitud = ++this.solicitudMotivos;

    this.cargandoMotivos = true;
    this.motivosLicencia = [];

    try {

      const re = await firstValueFrom(
        this.motivoLicenciaService.getListPorTipo(idTipoLicencia)
      );

      if (solicitud !== this.solicitudMotivos) {
        return false;
      }

      const result = this.leerRespuesta(re);

      if (result.code === '200') {

        this.motivosLicencia = result.data ?? [];

        return true;
      }

      Swal.fire(
        'Atención',
        result.message,
        'warning'
      );

      return false;

    } catch (error) {

      if (solicitud !== this.solicitudMotivos) {
        return false;
      }

      console.error(error);

      this.motivosLicencia = [];

      Swal.fire(
        'Error',
        'No se pudieron obtener los motivos de licencias.',
        'error'
      );

      return false;

    } finally {

      if (solicitud === this.solicitudMotivos) {
        this.cargandoMotivos = false;
      }
    }
  }

  // ==========================================
  // LISTADO INDIVIDUAL
  // ==========================================

  async listar(): Promise<void> {

    try {

      const re = await firstValueFrom(
        this.wsdl.getList(
          this.idPersonal,
          this.pagina,
          this.cantidad,
          this.busqueda
        )
      );

      const result = this.leerRespuesta(re);

      if (result.code === '200') {

        this.licencias = result.data ?? [];

        this.totalRegistros = result.totalRegistros ?? 0;
        this.totalPaginas = result.totalPaginas ?? 0;

        this.generarPaginas();

      } else {

        this.licencias = [];
        this.totalRegistros = 0;
        this.totalPaginas = 0;
        this.paginas = [];

        Swal.fire(
          'Atención',
          result.message,
          'warning'
        );
      }

    } catch (error) {

      console.error(error);

      this.licencias = [];
      this.totalRegistros = 0;
      this.totalPaginas = 0;
      this.paginas = [];

      Swal.fire(
        'Error',
        'No se pudieron obtener las licencias.',
        'error'
      );
    }
  }

  buscar(): void {

    this.pagina = 1;

    void this.listar();
  }

  // ==========================================
  // NUEVA LICENCIA
  // ==========================================

  nuevaLicencia(): void {

    if (this.guardando) {
      return;
    }

    this.limpiarFormulario();

    this.editando = false;

    this.item.personal = this.idPersonal;
    this.item.anio = new Date().getFullYear();
    this.item.totalDias = 0;
    this.item.estado = 'ACTIVA';
    this.item.activo = true;
    this.item.avisoViaje = false;

    this.mostrarFormulario = true;
  }

  // ==========================================
  // CAMBIAR TIPO
  // ==========================================

  async cambiarTipoLicencia(
    idTipoLicencia: number | null
  ): Promise<void> {

    if (this.guardando) {
      return;
    }

    ++this.solicitudMotivos;

    this.idTipoSeleccionado = idTipoLicencia;

    this.motivosLicencia = [];
    this.motivoSeleccionado = null;
    this.cargandoMotivos = false;

    this.limpiarConfiguracionMotivo();

    this.item.totalDias = 0;
    this.item.avisoViaje = false;

    if (!idTipoLicencia) {
      return;
    }

    this.item.idTipoLicencia = idTipoLicencia;

    await this.cargarMotivosLicencia(idTipoLicencia);
  }

  // ==========================================
  // CAMBIAR MOTIVO
  // ==========================================

  cambiarMotivoLicencia(
    idMotivoLicencia: number | null
  ): void {

    if (this.guardando) {
      return;
    }

    this.motivoSeleccionado = null;

    this.limpiarConfiguracionMotivo();

    this.item.totalDias = 0;
    this.item.avisoViaje = false;

    this.item.idTipoLicencia = this.idTipoSeleccionado;

    if (!idMotivoLicencia) {
      return;
    }

    const motivo = this.motivosLicencia.find(
      (m) => m.idMotivoLicencia === idMotivoLicencia
    );

    if (!motivo) {
      return;
    }

    this.asignarConfiguracionMotivo(motivo);
  }

  // ==========================================
  // CONFIGURACION DEL MOTIVO
  // ==========================================

  private asignarConfiguracionMotivo(
    motivo: MotivoLicencia
  ): void {

    this.motivoSeleccionado = motivo;

    this.item.motivoLicencia = motivo.idMotivoLicencia;
    this.item.idTipoLicencia = motivo.tipoLicencia;

    this.item.descripcionTipoLicencia =
      motivo.descripcionTipoLicencia ??
      this.tiposLicencia.find(
        (t) => t.idTipoLicencia === motivo.tipoLicencia
      )?.descripcion ??
      null;

    this.item.descripcionMotivoLicencia = motivo.descripcion;
    this.item.plazoMaximo = motivo.plazoMaximo;
    this.item.unidadTiempo = motivo.unidadTiempo;
    this.item.tipoComputo = motivo.tipoComputo;
    this.item.permiteFraccionar = motivo.permiteFraccionar;

    if (!this.permiteAvisoViaje) {
      this.item.avisoViaje = false;
    }
  }

  private limpiarConfiguracionMotivo(): void {

    this.item.tipoLicencia = null;
    this.item.motivoLicencia = null;
    this.item.idTipoLicencia = null;

    this.item.descripcionTipoLicencia = null;
    this.item.descripcionMotivoLicencia = null;

    this.item.plazoMaximo = null;
    this.item.unidadTiempo = null;
    this.item.tipoComputo = null;
    this.item.permiteFraccionar = null;
  }

  private limpiarFormulario(): void {

    ++this.solicitudMotivos;
    ++this.solicitudFormulario;

    this.item = new Licencias();

    this.idTipoSeleccionado = null;
    this.motivoSeleccionado = null;
    this.motivosLicencia = [];

    this.cargandoMotivos = false;
  }

  // ==========================================
  // AVISO DE VIAJE
  // ==========================================

  get permiteAvisoViaje(): boolean {

    return (
      this.motivoSeleccionado?.descripcion?.trim().toUpperCase() ===
      'LICENCIA ANUAL'
    );
  }

  esLicenciaAnual(licencia: Licencias): boolean {

    if (licencia.descripcionMotivoLicencia) {

      return (
        licencia.descripcionMotivoLicencia.trim().toUpperCase() ===
        'LICENCIA ANUAL'
      );
    }

    return licencia.tipoLicencia === 'ANUAL';
  }

  // ==========================================
  // PLAZO MAXIMO
  // ==========================================

  get plazoMaximoDias(): number | null {

    if (
      this.motivoSeleccionado?.unidadTiempo?.trim().toUpperCase() ===
      'DIAS'
    ) {
      return this.motivoSeleccionado.plazoMaximo;
    }

    return null;
  }

  get superaPlazoMaximo(): boolean {

    return (
      this.plazoMaximoDias !== null &&
      this.item.totalDias > this.plazoMaximoDias
    );
  }

  // ==========================================
  // GUARDAR LICENCIA
  // ==========================================

  async guardarLicencia(): Promise<void> {

    if (
      this.guardando ||
      this.cargandoMotivos ||
      this.cargandoTipos ||
      this.cargandoInicial ||
      !this.mostrarFormulario
    ) {
      return;
    }

    if (
      !Number.isInteger(this.item.anio) ||
      this.item.anio < 2000
    ) {

      Swal.fire(
        'Atención',
        'Debe ingresar un año válido.',
        'warning'
      );

      return;
    }

    if (!this.idTipoSeleccionado) {

      Swal.fire(
        'Atención',
        'Debe seleccionar el tipo de licencia.',
        'warning'
      );

      return;
    }

    if (
      !this.item.motivoLicencia ||
      !this.motivoSeleccionado ||
      this.motivoSeleccionado.idMotivoLicencia !==
        this.item.motivoLicencia ||
      this.motivoSeleccionado.tipoLicencia !==
        this.idTipoSeleccionado
    ) {

      Swal.fire(
        'Atención',
        'Debe seleccionar el motivo de licencia.',
        'warning'
      );

      return;
    }

    if (
      !Number.isInteger(this.item.totalDias) ||
      this.item.totalDias <= 0
    ) {

      Swal.fire(
        'Atención',
        'Debe ingresar una cantidad válida de días.',
        'warning'
      );

      return;
    }

    if (this.superaPlazoMaximo) {

      Swal.fire(
        'Atención',
        `El máximo permitido es de ${this.plazoMaximoDias} días.`,
        'warning'
      );

      return;
    }

    if (
      this.editando &&
      this.item.totalDias < this.item.diasUtilizados
    ) {

      Swal.fire(
        'Atención',
        `El total no puede ser menor a los ${this.item.diasUtilizados} días utilizados.`,
        'warning'
      );

      return;
    }

    // VALIDAR EXPEDIENTE

    this.item.nroExpte =
      this.item.nroExpte?.trim() || null;

    if (
      this.item.nroExpte &&
      this.item.nroExpte.length > 15
    ) {

      Swal.fire(
        'Atención',
        'El expediente no puede superar los 15 caracteres.',
        'warning'
      );

      return;
    }

    this.guardando = true;

    try {

      this.item.personal = this.idPersonal;
      this.item.activo = true;

      if (!this.permiteAvisoViaje) {
        this.item.avisoViaje = false;
      }

      let re;

      if (this.editando) {

        re = await firstValueFrom(
          this.wsdl.update(
            this.item.idLicencia,
            this.item
          )
        );

      } else {

        re = await firstValueFrom(
          this.wsdl.insert(this.item)
        );
      }

      const result = this.leerRespuesta(re);

      if (result.code === '200' || result.code === '201') {

        await Swal.fire({
          icon: 'success',

          title: this.editando
            ? 'Licencia actualizada correctamente'
            : 'Licencia creada correctamente',

          timer: 1500,
          showConfirmButton: false
        });

        this.mostrarFormulario = false;
        this.editando = false;

        this.limpiarFormulario();

        // NUEVO:
        // REGRESAR AL LISTADO GENERAL

        if (this.modoFormularioDirecto) {

          await this.router.navigate([
            '/pages/lst_licencias'
          ]);

          return;
        }

        // FUNCIONAMIENTO ANTERIOR

        if (result.code === '201') {
          this.pagina = 1;
        }

        await this.listar();

      } else {

        Swal.fire(
          'Atención',
          result.message,
          'warning'
        );
      }

    } catch (error: any) {

      console.error(error);

      const mensaje = this.obtenerMensajeError(
        error,
        this.editando
          ? 'No se pudo actualizar la licencia.'
          : 'No se pudo crear la licencia.'
      );

      Swal.fire(
        error?.status === 400 ? 'Atención' : 'Error',
        mensaje,
        error?.status === 400 ? 'warning' : 'error'
      );

    } finally {
      this.guardando = false;
    }
  }

  // ==========================================
  // CANCELAR FORMULARIO
  // ==========================================

  cancelarFormulario(): void {

    if (this.guardando) {
      return;
    }

    if (this.modoFormularioDirecto) {
      this.volver();
      return;
    }

    this.mostrarFormulario = false;
    this.editando = false;

    this.limpiarFormulario();
  }

  // ==========================================
  // EDITAR LICENCIA
  // ==========================================

  async editarLicencia(
    licencia: Licencias | number
  ): Promise<boolean> {

    if (this.guardando) {
      return false;
    }

    const idLicencia =
      typeof licencia === 'number'
        ? licencia
        : licencia.idLicencia;

    if (!Number.isInteger(idLicencia) || idLicencia <= 0) {
      return false;
    }

    this.limpiarFormulario();

    const solicitud = this.solicitudFormulario;

    this.mostrarFormulario = false;
    this.editando = false;

    try {

      const re = await firstValueFrom(
        this.wsdl.getId(idLicencia)
      );

      if (solicitud !== this.solicitudFormulario) {
        return false;
      }

      const result = this.leerRespuesta(re);

      if (result.code !== '200' || !result.dato) {

        Swal.fire(
          'Atención',
          result.message || 'No se encontró la licencia.',
          'warning'
        );

        return false;
      }

      // VERIFICAR QUE LA LICENCIA PERTENEZCA
      // AL PERSONAL SELECCIONADO

      if (
        result.dato.personal !== this.idPersonal ||
        !result.dato.activo
      ) {

        Swal.fire(
          'Atención',
          'La licencia no está disponible para este personal.',
          'warning'
        );

        return false;
      }

      this.item = Object.assign(
        new Licencias(),
        result.dato
      );

      this.idTipoSeleccionado =
        this.item.idTipoLicencia;

      const idMotivo = this.item.motivoLicencia;

      this.editando = true;
      this.mostrarFormulario = true;

      // CARGAR MOTIVOS CORRESPONDIENTES

      if (this.idTipoSeleccionado) {

        const cargado =
          await this.cargarMotivosLicencia(
            this.idTipoSeleccionado
          );

        if (
          solicitud !== this.solicitudFormulario ||
          !cargado
        ) {
          return false;
        }

        const motivo = this.motivosLicencia.find(
          (m) => m.idMotivoLicencia === idMotivo
        );

        if (motivo) {

          this.asignarConfiguracionMotivo(motivo);

        } else {

          this.motivoSeleccionado = null;

          Swal.fire(
            'Atención',
            'El motivo de esta licencia no se encuentra disponible en el catálogo activo.',
            'warning'
          );
        }
      }

      return true;

    } catch (error) {

      if (solicitud !== this.solicitudFormulario) {
        return false;
      }

      console.error(error);

      Swal.fire(
        'Error',
        'No se pudo obtener la licencia.',
        'error'
      );

      return false;
    }
  }

  // ==========================================
  // CLASE VISUAL DEL MOTIVO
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
        return 'bg-info';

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

  // ==========================================
  // VER DETALLE
  // ==========================================

  verDetalle(licencia: Licencias): void {

    this.router.navigate(
      ['/pages/abm_detalle_licencias', licencia.idLicencia],
      {
        queryParams: this.origenGeneral
          ? { origen: 'general' }
          : {}
      }
    );
  }

  // ==========================================
  // ANULAR LICENCIA
  // ==========================================

  async anularLicencia(
    licencia: Licencias
  ): Promise<void> {

    const confirmacion = await Swal.fire({

      title: '¿Anular licencia?',

      text: `Se anulará la licencia del año ${licencia.anio}.`,

      icon: 'warning',

      showCancelButton: true,

      confirmButtonText: 'Sí, anular',

      cancelButtonText: 'Cancelar'

    });

    if (!confirmacion.isConfirmed) {
      return;
    }

    try {

      const re = await firstValueFrom(
        this.wsdl.delete(licencia.idLicencia)
      );

      const result = this.leerRespuesta(re);

      if (result.code === '200') {

        if (
          this.mostrarFormulario &&
          this.item.idLicencia === licencia.idLicencia
        ) {
          this.cancelarFormulario();
        }

        Swal.fire({
          icon: 'success',
          title: 'Licencia anulada correctamente',
          timer: 1500,
          showConfirmButton: false
        });

        if (
          this.licencias.length === 1 &&
          this.pagina > 1
        ) {
          this.pagina--;
        }

        await this.listar();

      } else {

        Swal.fire(
          'Atención',
          result.message,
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
    }
  }

  // ==========================================
  // MENSAJE DE ERROR
  // ==========================================

  private obtenerMensajeError(
    error: any,
    mensajePredeterminado: string
  ): string {

    try {

      const resultado =
        typeof error?.error === 'string'
          ? JSON.parse(error.error)
          : error?.error;

      return resultado?.message ??
        mensajePredeterminado;

    } catch {
      return mensajePredeterminado;
    }
  }

  // ==========================================
  // PAGINACION
  // ==========================================

  cambiarPagina(pagina: number): void {

    if (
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

    for (let i = 1; i <= this.totalPaginas; i++) {
      this.paginas.push(i);
    }
  }

  // ==========================================
  // VOLVER
  // ==========================================

  volver(): void {

    if (this.guardando) {
      return;
    }

    if (this.origenGeneral) {

      this.router.navigate([
        '/pages/lst_licencias'
      ]);

      return;
    }

    this.router.navigate([
      '/pages/lst_personal_dti'
    ]);
  }
}