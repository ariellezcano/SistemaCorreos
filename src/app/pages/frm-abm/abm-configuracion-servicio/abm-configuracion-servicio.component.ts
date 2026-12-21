import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import Swal from 'sweetalert2';

import { ConfigHorarioServicio } from 'src/app/modelos/componentes/configHorarioServicio';
import { FeriadoServicio } from 'src/app/modelos/componentes/feriadoServicio';
import { Results } from 'src/app/modelos/results';


import { NavbarService } from 'src/app/services/navbar.service';
import { Utils } from 'src/app/utils/utils';
import { ConfiguracionServicioService } from 'src/app/services/componentes/configuracion-service.service';

@Component({
  selector: 'app-abm-configuracion-servicio',
  templateUrl: './abm-configuracion-servicio.component.html',
  styleUrls: ['./abm-configuracion-servicio.component.scss'],
})
export class AbmConfiguracionServicioComponent implements OnInit {

  rol: string = '';

  anio: number = new Date().getFullYear();

  cargando: boolean = false;

  horarios: ConfigHorarioServicio[] = [];

  feriados: FeriadoServicio[] = [];

  horarioEditando: ConfigHorarioServicio | null = null;

  constructor(
    private wsdl: ConfiguracionServicioService,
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

    if (this.puedeConsultar()) {
      this.listar();
    }
  }

  // =====================================================
  // PERMISOS
  // =====================================================

  puedeConsultar(): boolean {

    return [
      'DEVELOPER',
      'MANAGER',
      'ADMINISTRADOR',
    ].includes(this.rol);
  }

  puedeModificar(): boolean {

    return [
      'DEVELOPER',
      'MANAGER',
    ].includes(this.rol);
  }

  // =====================================================
  // CONTADORES
  // =====================================================

  get horariosHabituales(): ConfigHorarioServicio[] {

    return this.horarios.filter(
      x => x.tipoDia === 'LABORABLE'
    );
  }

  get horariosTurno(): ConfigHorarioServicio[] {

    return this.horarios.filter(
      x => x.tipoDia === 'TURNO'
    );
  }

  get feriadosGeneranTurno(): number {

    return this.feriados.filter(
      x => x.generaTurno && !this.esFinDeSemana(x.fecha)
    ).length;
  }

  // =====================================================
  // LISTAR CONFIGURACION
  // =====================================================

  async listar(): Promise<void> {

    await this.ejecutar(async () => {

      const [respuestaHorarios, respuestaFeriados] =
        await Promise.all([

          firstValueFrom(
            this.wsdl.getHorarios()
          ),

          firstValueFrom(
            this.wsdl.getFeriados(this.anio)
          ),

        ]);

      this.validarRespuesta(respuestaHorarios);

      this.validarRespuesta(respuestaFeriados);

      this.horarios = respuestaHorarios.data || [];

      this.feriados = respuestaFeriados.data || [];

      this.horarioEditando = null;
    });
  }

  // =====================================================
  // CONSULTAR FERIADOS POR AÑO
  // =====================================================

  async listarFeriados(): Promise<void> {

    if (!Number.isInteger(this.anio) ||
        this.anio < 1900 ||
        this.anio > 9998) {

      Swal.fire(
        'Atención',
        'Ingrese un año válido.',
        'warning'
      );

      return;
    }

    // Evitamos mostrar registros del año anterior
    // mientras se carga la nueva consulta.

    this.feriados = [];

    await this.ejecutar(async () => {

      const respuesta = await firstValueFrom(
        this.wsdl.getFeriados(this.anio)
      );

      this.validarRespuesta(respuesta);

      this.feriados = respuesta.data || [];
    });
  }

  // =====================================================
  // EDITAR HORARIO
  // =====================================================

  editarHorario(item: ConfigHorarioServicio): void {

    if (!this.puedeModificar() || this.cargando) {
      return;
    }

    this.horarioEditando = { ...item };
  }

  cancelarHorario(): void {

    this.horarioEditando = null;
  }

  // =====================================================
  // GUARDAR HORARIO
  // =====================================================

  async guardarHorario(): Promise<void> {

    if (!this.puedeModificar() ||
        !this.horarioEditando ||
        this.cargando) {
      return;
    }

    const item = { ...this.horarioEditando };

    const formatoHora = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (!formatoHora.test(item.horaDesde) ||
        !formatoHora.test(item.horaHasta) ||
        item.horaDesde >= item.horaHasta) {

      Swal.fire(
        'Atención',
        'Verifique las horas de inicio y finalización.',
        'warning'
      );

      return;
    }

    const otroHorario = this.horarios.find(
      x => x.tipoDia === item.tipoDia &&
        x.turno !== item.turno
    );

    if (otroHorario) {

      const invalido = item.turno === 'MANANA'
        ? item.horaHasta > otroHorario.horaDesde
        : item.horaDesde < otroHorario.horaHasta;

      if (invalido) {

        Swal.fire(
          'Atención',
          'Los horarios de mañana y tarde no pueden superponerse.',
          'warning'
        );

        return;
      }
    }

    await this.ejecutar(async () => {

      const respuesta = await firstValueFrom(
        this.wsdl.updateHorario(item)
      );

      this.validarRespuesta(respuesta);

      const actualizado = respuesta.dato || item;

      this.horarios = this.horarios.map(x =>
        x.idConfigHorarioServicio === item.idConfigHorarioServicio
          ? actualizado
          : x
      );

      this.horarioEditando = null;

      await this.notificar(
        respuesta.message ||
          'Horario actualizado correctamente.'
      );
    });
  }

  // =====================================================
  // CONFIGURAR FERIADO
  // =====================================================

  async cambiarTurnoFeriado(
    item: FeriadoServicio
  ): Promise<void> {

    if (!this.puedeModificar() ||
        this.cargando ||
        this.esFinDeSemana(item.fecha)) {
      return;
    }

    const nuevoEstado = !item.generaTurno;

    const confirmacion = await Swal.fire({
      title: nuevoEstado
        ? '¿Generar turno?'
        : '¿Quitar turno?',

      text: nuevoEstado
        ? 'Este día inhábil será considerado en la rotación de grupos.'
        : 'Este día inhábil no consumirá una posición en la rotación.',

      icon: 'question',

      showCancelButton: true,

      confirmButtonText: 'Confirmar',

      cancelButtonText: 'Cancelar',

      confirmButtonColor: '#0d6efd',
    });

    if (!confirmacion.isConfirmed) {
      return;
    }

    await this.ejecutar(async () => {

      const respuesta = await firstValueFrom(
        this.wsdl.updateFeriado(
          item.idCalendarioInhabil,
          nuevoEstado
        )
      );

      this.validarRespuesta(respuesta);

      const actualizado = respuesta.dato || {
        ...item,
        generaTurno: nuevoEstado,
      };

      this.feriados = this.feriados.map(x =>
        x.idCalendarioInhabil === item.idCalendarioInhabil
          ? actualizado
          : x
      );

      await this.notificar(
        respuesta.message ||
          'Configuración actualizada correctamente.'
      );
    });
  }

  // =====================================================
  // DETECTAR FIN DE SEMANA
  // =====================================================

  esFinDeSemana(fecha: string): boolean {

    if (!fecha) {
      return false;
    }

    const fechaLocal = new Date(
      fecha.substring(0, 10) + 'T12:00:00'
    );

    const dia = fechaLocal.getDay();

    return dia === 0 || dia === 6;
  }

  // =====================================================
  // RESPUESTAS Y ERRORES
  // =====================================================

  private validarRespuesta<T>(
    respuesta: Results<T>
  ): void {

    if (!respuesta || respuesta.code !== '200') {

      throw new Error(
        respuesta?.message ||
          'No fue posible realizar la operación.'
      );
    }
  }

  private async ejecutar(
    operacion: () => Promise<void>
  ): Promise<void> {

    if (this.cargando || !this.puedeConsultar()) {
      return;
    }

    this.cargando = true;

    try {

      await operacion();

    } catch (error: any) {

      console.error(error);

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

  private async notificar(
    mensaje: string
  ): Promise<void> {

    await Swal.fire({
      icon: 'success',

      title: mensaje,

      toast: true,

      position: 'top-end',

      showConfirmButton: false,

      timer: 1800,
    });
  }

  // =====================================================
  // NAVEGACION
  // =====================================================

  volver(): void {

    this.navbarService.setModo('personal');

    this.router.navigate([
      '/pages/panel_personal'
    ]);
  }
}