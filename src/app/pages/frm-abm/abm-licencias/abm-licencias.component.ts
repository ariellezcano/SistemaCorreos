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

  idPersonal: number = 0;
  idTipoSeleccionado: number | null = null;

  busqueda: string = '';

  pagina: number = 1;
  cantidad: number = 10;

  totalRegistros: number = 0;
  totalPaginas: number = 0;

  paginas: number[] = [];

  item: Licencias = new Licencias();

  editando: boolean = false;
  mostrarFormulario: boolean = false;

  cargandoTipos: boolean = false;
  cargandoMotivos: boolean = false;
  guardando: boolean = false;

  private solicitudMotivos: number = 0;
  private solicitudFormulario: number = 0;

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
    const id = this.route.snapshot.paramMap.get('id');

    if (id && Number(id) > 0) {
      this.idPersonal = Number(id);

      this.obtenerPersonal();
      this.listar();
      this.cargarTiposLicencia();
    } else {
      Swal.fire('Atención', 'No se encontró el personal', 'warning');

      this.volver();
    }
  }

  // ==========================================
  // OBTENER PERSONAL
  // ==========================================

  async obtenerPersonal() {
    try {
      const re = await firstValueFrom(
        this.personalService.getId(this.idPersonal),
      );

      const result = JSON.parse(JSON.stringify(re));

      if (result.code === '200') {
        this.personal = result.dato;
      } else {
        Swal.fire('Atención', result.message, 'warning');
      }
    } catch (error) {
      console.error(error);

      Swal.fire('Error', 'No se pudo obtener el personal', 'error');
    }
  }

  // ==========================================
  // LISTAR TIPOS DE LICENCIAS
  // ==========================================

  async cargarTiposLicencia() {
    this.cargandoTipos = true;

    try {
      const re = await firstValueFrom(this.tipoLicenciaService.getList());

      const result = JSON.parse(JSON.stringify(re));

      if (result.code === '200') {
        this.tiposLicencia = result.data ?? [];
      } else {
        this.tiposLicencia = [];

        Swal.fire('Atención', result.message, 'warning');
      }
    } catch (error) {
      console.error(error);

      this.tiposLicencia = [];

      Swal.fire(
        'Error',
        'No se pudieron obtener los tipos de licencias',
        'error',
      );
    } finally {
      this.cargandoTipos = false;
    }
  }

  // ==========================================
  // LISTAR MOTIVOS POR TIPO
  // ==========================================

  async cargarMotivosLicencia(idTipoLicencia: number): Promise<boolean> {
    const solicitud = ++this.solicitudMotivos;

    this.cargandoMotivos = true;
    this.motivosLicencia = [];

    try {
      const re = await firstValueFrom(
        this.motivoLicenciaService.getListPorTipo(idTipoLicencia),
      );

      if (solicitud !== this.solicitudMotivos) {
        return false;
      }

      const result = JSON.parse(JSON.stringify(re));

      if (result.code === '200') {
        this.motivosLicencia = result.data ?? [];

        return true;
      }

      Swal.fire('Atención', result.message, 'warning');

      return false;
    } catch (error) {
      if (solicitud !== this.solicitudMotivos) {
        return false;
      }

      console.error(error);

      this.motivosLicencia = [];

      Swal.fire(
        'Error',
        'No se pudieron obtener los motivos de licencias',
        'error',
      );

      return false;
    } finally {
      if (solicitud === this.solicitudMotivos) {
        this.cargandoMotivos = false;
      }
    }
  }

  // ==========================================
  // LISTAR LICENCIAS
  // ==========================================

  async listar() {
    try {
      const re = await firstValueFrom(
        this.wsdl.getList(
          this.idPersonal,
          this.pagina,
          this.cantidad,
          this.busqueda,
        ),
      );

      const result = JSON.parse(JSON.stringify(re));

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

        Swal.fire('Atención', result.message, 'warning');
      }
    } catch (error) {
      console.error(error);

      this.licencias = [];
      this.totalRegistros = 0;
      this.totalPaginas = 0;
      this.paginas = [];

      Swal.fire('Error', 'No se pudieron obtener las licencias', 'error');
    }
  }

  // ==========================================
  // BUSCAR
  // ==========================================

  buscar() {
    this.pagina = 1;

    this.listar();
  }

  // ==========================================
  // NUEVA LICENCIA
  // ==========================================

  nuevaLicencia() {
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
  // CAMBIAR TIPO DE LICENCIA
  // ==========================================

  async cambiarTipoLicencia(idTipoLicencia: number | null) {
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
  // CAMBIAR MOTIVO DE LICENCIA
  // ==========================================

  cambiarMotivoLicencia(idMotivoLicencia: number | null) {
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
      (m) => m.idMotivoLicencia === idMotivoLicencia,
    );

    if (!motivo) {
      return;
    }

    this.asignarConfiguracionMotivo(motivo);
  }

  // ==========================================
  // ASIGNAR CONFIGURACION DEL MOTIVO
  // ==========================================

  private asignarConfiguracionMotivo(motivo: MotivoLicencia) {
    this.motivoSeleccionado = motivo;

    this.item.motivoLicencia = motivo.idMotivoLicencia;

    this.item.idTipoLicencia = motivo.tipoLicencia;

    this.item.descripcionTipoLicencia =
      motivo.descripcionTipoLicencia ??
      this.tiposLicencia.find((t) => t.idTipoLicencia === motivo.tipoLicencia)
        ?.descripcion ??
      null;

    this.item.descripcionMotivoLicencia = motivo.descripcion;

    this.item.plazoMaximo = motivo.plazoMaximo;

    this.item.unidadTiempo = motivo.unidadTiempo;

    this.item.tipoComputo = motivo.tipoComputo;

    this.item.permiteFraccionar = motivo.permiteFraccionar;

    // El backend asigna el valor antiguo de tipoLicencia.
    // No necesitamos determinarlo manualmente.

    if (!this.permiteAvisoViaje) {
      this.item.avisoViaje = false;
    }
  }

  // ==========================================
  // LIMPIAR CONFIGURACION
  // ==========================================

  private limpiarConfiguracionMotivo() {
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

  // ==========================================
  // LIMPIAR FORMULARIO
  // ==========================================

  private limpiarFormulario() {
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

    // Compatibilidad con registros anteriores

    return licencia.tipoLicencia === 'ANUAL';
  }

  // ==========================================
  // PLAZO MAXIMO EN DIAS
  // ==========================================

  get plazoMaximoDias(): number | null {
    if (
      this.motivoSeleccionado?.unidadTiempo?.trim().toUpperCase() === 'DIAS'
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

  async guardarLicencia() {
    if (this.guardando || this.cargandoMotivos) {
      return;
    }

    if (!Number.isInteger(this.item.anio) || this.item.anio < 2000) {
      Swal.fire('Atención', 'Debe ingresar un año válido', 'warning');

      return;
    }

    if (!this.idTipoSeleccionado) {
      Swal.fire('Atención', 'Debe seleccionar el tipo de licencia', 'warning');

      return;
    }

    if (
      !this.item.motivoLicencia ||
      !this.motivoSeleccionado ||
      this.motivoSeleccionado.idMotivoLicencia !== this.item.motivoLicencia ||
      this.motivoSeleccionado.tipoLicencia !== this.idTipoSeleccionado
    ) {
      Swal.fire(
        'Atención',
        'Debe seleccionar el motivo de licencia',
        'warning',
      );

      return;
    }

    if (!Number.isInteger(this.item.totalDias) || this.item.totalDias <= 0) {
      Swal.fire(
        'Atención',
        'Debe ingresar una cantidad válida de días',
        'warning',
      );

      return;
    }

    if (this.superaPlazoMaximo) {
      Swal.fire(
        'Atención',
        `El máximo permitido es de ${this.plazoMaximoDias} días`,
        'warning',
      );

      return;
    }

    // VALIDAR DIAS UTILIZADOS AL EDITAR

    if (this.editando && this.item.totalDias < this.item.diasUtilizados) {
      Swal.fire(
        'Atención',
        `El total no puede ser menor a los ${this.item.diasUtilizados} días utilizados`,
        'warning',
      );

      return;
    }

    // VALIDAR LONGITUD DEL EXPEDIENTE

    this.item.nroExpte = this.item.nroExpte?.trim() || null;

    if (this.item.nroExpte && this.item.nroExpte.length > 15) {
      Swal.fire(
        'Atención',
        'El expediente no puede superar los 15 caracteres',
        'warning',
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
          this.wsdl.update(this.item.idLicencia, this.item),
        );
      } else {
        re = await firstValueFrom(this.wsdl.insert(this.item));
      }

      const result = JSON.parse(JSON.stringify(re));

      if (result.code === '200' || result.code === '201') {
        await Swal.fire({
          icon: 'success',
          title: this.editando
            ? 'Licencia actualizada correctamente'
            : 'Licencia creada correctamente',
          timer: 1500,
          showConfirmButton: false,
        });

        this.mostrarFormulario = false;
        this.editando = false;

        this.limpiarFormulario();

        if (result.code === '201') {
          this.pagina = 1;
        }

        await this.listar();
      } else {
        Swal.fire('Atención', result.message, 'warning');
      }
    } catch (error: any) {
      console.error(error);

      const mensaje = this.obtenerMensajeError(
        error,
        this.editando
          ? 'No se pudo actualizar la licencia'
          : 'No se pudo crear la licencia',
      );

      Swal.fire(
        error?.status === 400 ? 'Atención' : 'Error',
        mensaje,
        error?.status === 400 ? 'warning' : 'error',
      );
    } finally {
      this.guardando = false;
    }
  }

  // ==========================================
  // CANCELAR FORMULARIO
  // ==========================================

  cancelarFormulario() {
    if (this.guardando) {
      return;
    }

    this.mostrarFormulario = false;
    this.editando = false;

    this.limpiarFormulario();
  }

  // ==========================================
  // EDITAR LICENCIA
  // ==========================================

  async editarLicencia(licencia: Licencias) {
    if (this.guardando) {
      return;
    }

    this.limpiarFormulario();

    const solicitud = this.solicitudFormulario;

    this.mostrarFormulario = false;
    this.editando = false;

    try {
      const re = await firstValueFrom(this.wsdl.getId(licencia.idLicencia));

      if (solicitud !== this.solicitudFormulario) {
        return;
      }

      const result = JSON.parse(JSON.stringify(re));

      if (result.code !== '200' || !result.dato) {
        Swal.fire('Atención', result.message, 'warning');

        return;
      }

      this.item = Object.assign(new Licencias(), result.dato);

      this.idTipoSeleccionado = this.item.idTipoLicencia;

      const idMotivo = this.item.motivoLicencia;

      this.editando = true;
      this.mostrarFormulario = true;

      // CARGAR LOS MOTIVOS DEL TIPO EXISTENTE

      if (this.idTipoSeleccionado) {
        const cargado = await this.cargarMotivosLicencia(
          this.idTipoSeleccionado,
        );

        if (solicitud !== this.solicitudFormulario || !cargado) {
          return;
        }

        // RECUPERAR EL MOTIVO ORIGINAL

        const motivo = this.motivosLicencia.find(
          (m) => m.idMotivoLicencia === idMotivo,
        );

        if (motivo) {
          this.asignarConfiguracionMotivo(motivo);
        } else {
          this.motivoSeleccionado = null;

          Swal.fire(
            'Atención',
            'El motivo de esta licencia no se encuentra disponible en el catálogo activo',
            'warning',
          );
        }
      }
    } catch (error) {
      if (solicitud !== this.solicitudFormulario) {
        return;
      }

      console.error(error);

      Swal.fire('Error', 'No se pudo obtener la licencia', 'error');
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
    )
      .trim()
      .toUpperCase();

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

  verDetalle(licencia: Licencias) {
    this.router.navigate(['pages/abm_detalle_licencias', licencia.idLicencia]);
  }

  // ==========================================
  // ANULAR LICENCIA
  // ==========================================

  async anularLicencia(licencia: Licencias) {
    const confirmacion = await Swal.fire({
      title: '¿Anular licencia?',
      text: `Se anulará la licencia del año ${licencia.anio}.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, anular',
      cancelButtonText: 'Cancelar',
    });

    if (!confirmacion.isConfirmed) {
      return;
    }

    try {
      const re = await firstValueFrom(this.wsdl.delete(licencia.idLicencia));

      const result = JSON.parse(JSON.stringify(re));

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
          showConfirmButton: false,
        });

        if (this.licencias.length === 1 && this.pagina > 1) {
          this.pagina--;
        }

        await this.listar();
      } else {
        Swal.fire('Atención', result.message, 'warning');
      }
    } catch (error) {
      console.error(error);

      Swal.fire(
        'Error',
        this.obtenerMensajeError(error, 'No se pudo anular la licencia'),
        'error',
      );
    }
  }

  // ==========================================
  // MENSAJE DE ERROR DE LA API
  // ==========================================

  private obtenerMensajeError(
    error: any,
    mensajePredeterminado: string,
  ): string {
    try {
      const resultado =
        typeof error?.error === 'string'
          ? JSON.parse(error.error)
          : error?.error;

      return resultado?.message ?? mensajePredeterminado;
    } catch {
      return mensajePredeterminado;
    }
  }

  // ==========================================
  // PAGINACION
  // ==========================================

  cambiarPagina(pagina: number) {
    if (pagina < 1 || pagina > this.totalPaginas || pagina === this.pagina) {
      return;
    }

    this.pagina = pagina;

    this.listar();
  }

  generarPaginas() {
    this.paginas = [];

    for (let i = 1; i <= this.totalPaginas; i++) {
      this.paginas.push(i);
    }
  }

  // ==========================================
  // VOLVER
  // ==========================================

  volver() {
    this.router.navigate(['pages/lst_personal_dti']);
  }
}
