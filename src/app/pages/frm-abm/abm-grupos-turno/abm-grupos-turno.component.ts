import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import Swal from 'sweetalert2';

import { GrupoTurno } from 'src/app/modelos/componentes/grupoTurno';
import { DetalleGrupoTurno } from 'src/app/modelos/componentes/DetalleGrupoTurno';
import { Results } from 'src/app/modelos/results';

import { GrupoTurnoService } from 'src/app/services/componentes/grupo-turno.service';
import { NavbarService } from 'src/app/services/navbar.service';
import { Utils } from 'src/app/utils/utils';

@Component({
  selector: 'app-abm-grupos-turno',
  templateUrl: './abm-grupos-turno.component.html',
  styleUrls: ['./abm-grupos-turno.component.scss'],
})
export class AbmGruposTurnoComponent implements OnInit {

  rol: string = '';

  grupos: GrupoTurno[] = [];

  grupoSeleccionado: GrupoTurno | null = null;

  integrantes: DetalleGrupoTurno[] = [];

  personalDisponible: DetalleGrupoTurno[] = [];

  grupo: GrupoTurno = new GrupoTurno();

  integrante: DetalleGrupoTurno = new DetalleGrupoTurno();

  mostrarFormularioGrupo: boolean = false;

  mostrarFormularioIntegrante: boolean = false;

  editandoGrupo: boolean = false;

  editandoIntegrante: boolean = false;

  incluirInactivos: boolean = false;

  verHistorial: boolean = false;

  cargando: boolean = false;

  constructor(
    private wsdl: GrupoTurnoService,
    private router: Router,
    private navbarService: NavbarService
  ) {}

  // =====================================================
  // INICIALIZACION
  // =====================================================

  ngOnInit(): void {
    try {
      const usuario = JSON.parse(
        Utils.getSession('personal') || '{}'
      );

      this.rol = String(usuario.rol || '')
        .trim()
        .toUpperCase();
    } catch {
      this.rol = '';
    }

    this.navbarService.setModo('personal');

    if (this.puedeOperar()) {
      this.listar();
    }
  }

  // =====================================================
  // PERMISOS
  // =====================================================

  puedeOperar(): boolean {
    return [
      'DEVELOPER',
      'MANAGER',
      'ADMINISTRADOR',
    ].includes(this.rol);
  }

  puedeEliminar(): boolean {
    return [
      'DEVELOPER',
      'MANAGER',
    ].includes(this.rol);
  }

  // =====================================================
  // CONTADORES
  // =====================================================

  get gruposActivos(): GrupoTurno[] {
    return this.grupos.filter(x => x.activo);
  }

  get totalGrupos(): number {
    return this.gruposActivos.length;
  }

  get totalIntegrantes(): number {
    return this.gruposActivos.reduce(
      (total, item) =>
        total + (item.totalIntegrantes || 0),
      0
    );
  }

  get totalDisponibles(): number {
    return this.personalDisponible.length;
  }

  get integrantesActivos(): DetalleGrupoTurno[] {
    return this.integrantes.filter(x => x.activo);
  }

  get historialIntegrantes(): DetalleGrupoTurno[] {
    return this.integrantes.filter(x => !x.activo);
  }

  get gruposDestino(): GrupoTurno[] {

    if (!this.editandoIntegrante) {
      return this.gruposActivos;
    }

    return this.gruposActivos.filter(
      x => x.idGrupoTurno !==
        this.grupoSeleccionado?.idGrupoTurno
    );
  }

  // =====================================================
  // LISTAR
  // =====================================================

  async listar(): Promise<void> {

    const idAnterior =
      this.grupoSeleccionado?.idGrupoTurno || 0;

    await this.ejecutar(async () => {
      this.cancelarFormularios();
      await this.cargarDatos(idAnterior);
    });
  }

  private async cargarDatos(
    idGrupo: number = 0
  ): Promise<void> {

    const [respuestaGrupos, respuestaPersonal] =
      await Promise.all([
        firstValueFrom(
          this.wsdl.getList(this.incluirInactivos)
        ),

        firstValueFrom(
          this.wsdl.getPersonalDisponible()
        ),
      ]);

    this.validarRespuesta(respuestaGrupos);
    this.validarRespuesta(respuestaPersonal);

    this.grupos = respuestaGrupos.data || [];

    this.personalDisponible =
      respuestaPersonal.data || [];

    const grupoEncontrado = this.grupos.find(
      x => x.idGrupoTurno === idGrupo
    );

    this.grupoSeleccionado =
      grupoEncontrado ||
      this.gruposActivos[0] ||
      this.grupos[0] ||
      null;

    this.integrantes = [];

    if (this.grupoSeleccionado) {
      await this.cargarIntegrantes();
    }
  }

  // =====================================================
  // SELECCIONAR GRUPO
  // =====================================================

  async seleccionarGrupo(
    grupo: GrupoTurno
  ): Promise<void> {

    if (this.cargando) {
      return;
    }

    this.cancelarFormularios();

    this.grupoSeleccionado = grupo;

    this.integrantes = [];

    this.verHistorial = !grupo.activo;

    await this.ejecutar(async () => {
      await this.cargarIntegrantes();
    });
  }

  private async cargarIntegrantes(): Promise<void> {

    if (!this.grupoSeleccionado) {
      this.integrantes = [];
      return;
    }

    const respuesta = await firstValueFrom(
      this.wsdl.getIntegrantes(
        this.grupoSeleccionado.idGrupoTurno,
        this.verHistorial
      )
    );

    this.validarRespuesta(respuesta);

    this.integrantes = respuesta.data || [];
  }

  async cambiarHistorial(): Promise<void> {
    await this.ejecutar(async () => {
      await this.cargarIntegrantes();
    });
  }

  async cambiarInactivos(): Promise<void> {
    await this.listar();
  }

  // =====================================================
  // NUEVO GRUPO
  // =====================================================

  nuevoGrupo(): void {

    if (!this.puedeOperar() || this.cargando) {
      return;
    }

    this.cancelarFormularios();

    this.grupo = new GrupoTurno();

    const ultimoOrden = Math.max(
      0,
      ...this.gruposActivos.map(x => x.orden)
    );

    this.grupo.orden = ultimoOrden + 1;

    this.grupo.nombre =
      'GRUPO ' + this.grupo.orden;

    this.editandoGrupo = false;

    this.mostrarFormularioGrupo = true;
  }

  // =====================================================
  // EDITAR GRUPO
  // =====================================================

  editarGrupo(item: GrupoTurno): void {

    if (!this.puedeOperar() ||
        !item.activo ||
        this.cargando) {
      return;
    }

    this.cancelarFormularios();

    this.grupo = { ...item };

    this.editandoGrupo = true;

    this.mostrarFormularioGrupo = true;
  }

  // =====================================================
  // GUARDAR GRUPO
  // =====================================================

  async guardarGrupo(): Promise<void> {

    if (!this.puedeOperar() || this.cargando) {
      return;
    }

    this.grupo.nombre =
      (this.grupo.nombre || '')
      .trim()
      .toUpperCase();

    if (!this.grupo.nombre ||
        this.grupo.nombre.length > 50 ||
        (this.grupo.descripcion?.length || 0) > 200 ||
        !Number.isInteger(this.grupo.orden) ||
        this.grupo.orden <= 0) {

      Swal.fire(
        'Atención',
        'Ingrese un nombre y un orden válido.',
        'warning'
      );

      return;
    }

    const duplicado = this.gruposActivos.some(x =>
      x.idGrupoTurno !== this.grupo.idGrupoTurno &&
      (
        x.nombre.trim().toUpperCase() === this.grupo.nombre ||
        x.orden === this.grupo.orden
      )
    );

    if (duplicado) {

      Swal.fire(
        'Atención',
        'Ya existe un grupo con ese nombre u orden.',
        'warning'
      );

      return;
    }

    await this.ejecutar(async () => {

      const respuesta = this.editandoGrupo
        ? await firstValueFrom(
            this.wsdl.update(
              this.grupo.idGrupoTurno,
              this.grupo
            )
          )
        : await firstValueFrom(
            this.wsdl.insert(this.grupo)
          );

      this.validarRespuesta(respuesta);

      const id =
        respuesta.dato?.idGrupoTurno ||
        this.grupo.idGrupoTurno;

      this.cancelarFormularioGrupo();

      await this.recargarDespuesDeGuardar(
        id,
        respuesta.message ||
          'Grupo guardado correctamente.'
      );
    });
  }

  // =====================================================
  // DESACTIVAR GRUPO
  // =====================================================

  async eliminarGrupo(
    grupo: GrupoTurno
  ): Promise<void> {

    if (!this.puedeEliminar() ||
        !grupo.activo ||
        this.cargando) {
      return;
    }

    const confirmacion = await Swal.fire({
      title: '¿Desactivar grupo?',
      text:
        'Se desactivará ' + grupo.nombre +
        ' y sus asignaciones actuales. Se conservará el historial.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Desactivar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc3545',
    });

    if (!confirmacion.isConfirmed) {
      return;
    }

    await this.ejecutar(async () => {

      const respuesta = await firstValueFrom(
        this.wsdl.delete(grupo.idGrupoTurno)
      );

      this.validarRespuesta(respuesta);

      this.cancelarFormularios();

      await this.recargarDespuesDeGuardar(
        0,
        respuesta.message ||
          'Grupo desactivado correctamente.'
      );
    });
  }

  // =====================================================
  // NUEVO INTEGRANTE
  // =====================================================

  nuevoIntegrante(): void {

    if (!this.puedeOperar() ||
        !this.grupoSeleccionado?.activo ||
        this.cargando) {
      return;
    }

    if (this.personalDisponible.length === 0) {

      Swal.fire(
        'Atención',
        'No existe personal activo sin grupo asignado.',
        'info'
      );

      return;
    }

    this.cancelarFormularios();

    this.integrante = new DetalleGrupoTurno();

    this.integrante.grupoTurno =
      this.grupoSeleccionado.idGrupoTurno;

    this.editandoIntegrante = false;

    this.mostrarFormularioIntegrante = true;
  }

  // =====================================================
  // TRASLADAR INTEGRANTE
  // =====================================================

  editarIntegrante(
    item: DetalleGrupoTurno
  ): void {

    if (!this.puedeOperar() ||
        !item.activo ||
        !item.personalActivo ||
        this.cargando) {
      return;
    }

    const otrosGrupos = this.gruposActivos.filter(
      x => x.idGrupoTurno !== item.grupoTurno
    );

    if (otrosGrupos.length === 0) {

      Swal.fire(
        'Atención',
        'No existen otros grupos activos para trasladar el personal.',
        'info'
      );

      return;
    }

    this.cancelarFormularios();

    this.integrante = { ...item };

    // Obliga a seleccionar un grupo de destino.

    this.integrante.grupoTurno = 0;

    this.editandoIntegrante = true;

    this.mostrarFormularioIntegrante = true;
  }

  // =====================================================
  // GUARDAR INTEGRANTE
  // =====================================================

  async guardarIntegrante(): Promise<void> {

    if (!this.puedeOperar() || this.cargando) {
      return;
    }

    if (this.integrante.personal <= 0 ||
        this.integrante.grupoTurno <= 0) {

      Swal.fire(
        'Atención',
        'Seleccione el personal y el grupo de turno.',
        'warning'
      );

      return;
    }

    await this.ejecutar(async () => {

      const respuesta = this.editandoIntegrante
        ? await firstValueFrom(
            this.wsdl.updateIntegrante(
              this.integrante.idDetalleGrupoTurno,
              this.integrante
            )
          )
        : await firstValueFrom(
            this.wsdl.insertIntegrante(this.integrante)
          );

      this.validarRespuesta(respuesta);

      const idDestino = this.integrante.grupoTurno;

      this.cancelarFormularioIntegrante();

      await this.recargarDespuesDeGuardar(
        idDestino,
        respuesta.message ||
          'Integrante guardado correctamente.'
      );
    });
  }

  // =====================================================
  // QUITAR INTEGRANTE
  // =====================================================

  async eliminarIntegrante(
    item: DetalleGrupoTurno
  ): Promise<void> {

    if (!this.puedeOperar() ||
        !item.activo ||
        this.cargando) {
      return;
    }

    const confirmacion = await Swal.fire({
      title: '¿Quitar integrante?',
      text:
        `Se quitará a ${item.apellidoPersonal}, ` +
        `${item.nombrePersonal} del grupo de turno.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Quitar integrante',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc3545',
    });

    if (!confirmacion.isConfirmed) {
      return;
    }

    await this.ejecutar(async () => {

      const respuesta = await firstValueFrom(
        this.wsdl.deleteIntegrante(
          item.idDetalleGrupoTurno
        )
      );

      this.validarRespuesta(respuesta);

      const idGrupo =
        this.grupoSeleccionado?.idGrupoTurno || 0;

      this.cancelarFormularioIntegrante();

      await this.recargarDespuesDeGuardar(
        idGrupo,
        respuesta.message ||
          'Integrante quitado correctamente.'
      );
    });
  }

  // =====================================================
  // CANCELAR FORMULARIOS
  // =====================================================

  cancelarFormularioGrupo(): void {

    this.mostrarFormularioGrupo = false;

    this.editandoGrupo = false;

    this.grupo = new GrupoTurno();
  }

  cancelarFormularioIntegrante(): void {

    this.mostrarFormularioIntegrante = false;

    this.editandoIntegrante = false;

    this.integrante = new DetalleGrupoTurno();
  }

  cancelarFormularios(): void {

    this.cancelarFormularioGrupo();

    this.cancelarFormularioIntegrante();
  }

  // =====================================================
  // VALIDACION DE RESPUESTAS
  // =====================================================

  private validarRespuesta<T>(
    respuesta: Results<T>
  ): void {

    if (!respuesta ||
        !['200', '201'].includes(
          respuesta.code || ''
        )) {

      throw new Error(
        respuesta?.message ||
          'No fue posible realizar la operación.'
      );
    }
  }

  private async ejecutar(
    operacion: () => Promise<void>
  ): Promise<void> {

    if (this.cargando || !this.puedeOperar()) {
      return;
    }

    this.cargando = true;

    try {

      await operacion();

    } catch (error: any) {

      console.error(
        'Error grupos de turno:',
        error
      );

      await Swal.fire({
        title: 'Atención',
        text:
          error?.error?.message ||
          error?.message ||
          'No fue posible completar la operación.',
        icon: 'error',
      });

    } finally {

      this.cargando = false;
    }
  }

  private async recargarDespuesDeGuardar(
    idGrupo: number,
    mensaje: string
  ): Promise<void> {

    try {

      await this.cargarDatos(idGrupo);

    } catch (error) {

      console.error(error);

      this.grupos = [];
      this.integrantes = [];
      this.personalDisponible = [];
      this.grupoSeleccionado = null;

      await Swal.fire(
        'Operación guardada',
        'La operación se guardó, pero no se pudo actualizar el listado. Presione Actualizar.',
        'warning'
      );

      return;
    }

    await Swal.fire({
      icon: 'success',
      title: mensaje,
      position: 'top-end',
      showConfirmButton: false,
      timer: 1800,
      toast: true,
    });
  }

  // =====================================================
  // NAVEGACION
  // =====================================================

  volver(): void {

  // this.navbarService.setModo('personal');

    this.router.navigate([
      '/pages/panel_personal'
    ]);
  }
}