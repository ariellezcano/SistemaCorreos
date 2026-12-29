import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { Utils } from 'src/app/utils/utils';
import { NavbarService } from 'src/app/services/navbar.service';
import { ReportesPersonalService } from 'src/app/services/componentes/reportes-personal.service';

import {
  ConsultaPersonalDTI,
  ConsultaServicioDTIFila,
  ConsultaServiciosDTIFiltro,
  ConsultaServiciosDTIResultado,
} from 'src/app/modelos/componentes/consultaServiciosDTI';

@Component({
  selector: 'app-reportes-personal',
  templateUrl: './reportes-personal.component.html',
  styleUrls: ['./reportes-personal.component.scss'],
})
export class ReportesPersonalComponent implements OnInit, OnDestroy {
  rol = '';
  cargando = false;
  errorConsulta = '';

  filtro: ConsultaServiciosDTIFiltro = {
    fechaDesde: '',
    fechaHasta: '',
    idPersonal: null,
    tipoServicio: '',
    turno: '',
    paginaActual: 1,
    tamanoPagina: 50,
  };

  personas: ConsultaPersonalDTI[] = [];
  resultado: ConsultaServiciosDTIResultado | null = null;

  private destruido = false;

  constructor(
    private wsdl: ReportesPersonalService,
    private router: Router,
    private navbarService: NavbarService
  ) {}

  // ======================================================
  // INICIALIZACION
  // ======================================================

  ngOnInit(): void {
    this.navbarService.setModo('personal');

    try {
      const personal = JSON.parse(Utils.getSession('personal') || '{}');
      this.rol = String(personal.rol || '').trim().toUpperCase();
    } catch {
      this.rol = '';
    }

    this.establecerMesActual();

    if (this.puedeConsultar) {
      void this.consultar(1);
    }
  }

  ngOnDestroy(): void {
    this.destruido = true;
  }

  get puedeConsultar(): boolean {
    return ['DEVELOPER', 'MANAGER', 'ADMINISTRADOR'].includes(this.rol);
  }

  private fechaISO(fecha: Date): string {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');

    return anio + '-' + mes + '-' + dia;
  }

  private establecerMesActual(): void {
    const hoy = new Date();
    this.filtro.fechaDesde = this.fechaISO(
      new Date(hoy.getFullYear(), hoy.getMonth(), 1)
    );
    this.filtro.fechaHasta = this.fechaISO(
      new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0)
    );
  }

  // ======================================================
  // FILTROS
  // ======================================================

  cambiarFecha(campo: 'fechaDesde' | 'fechaHasta', valor: string): void {
    if (this.cargando) return;

    this.filtro[campo] = valor;
    this.filtro.idPersonal = null;
    this.personas = [];
    this.invalidarResultado();
  }

  invalidarResultado(): void {
    if (this.cargando) return;

    this.resultado = null;
    this.errorConsulta = '';
    this.filtro.paginaActual = 1;
  }

  limpiar(): void {
    if (this.cargando || !this.puedeConsultar) return;

    this.establecerMesActual();
    this.filtro.idPersonal = null;
    this.filtro.tipoServicio = '';
    this.filtro.turno = '';
    this.filtro.tamanoPagina = 50;

    this.personas = [];
    this.invalidarResultado();
    void this.consultar(1);
  }

  private fechaValida(valor: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor) || valor < '1900-01-01') {
      return false;
    }

    const fecha = new Date(valor + 'T00:00:00Z');
    return Number.isFinite(fecha.getTime()) &&
      fecha.toISOString().substring(0, 10) === valor;
  }

  private validarFiltro(): string {
    const desde = this.filtro.fechaDesde;
    const hasta = this.filtro.fechaHasta;

    if (!this.fechaValida(desde) || !this.fechaValida(hasta)) {
      return 'Seleccione fechas válidas.';
    }

    const dias = (
      Date.parse(hasta + 'T00:00:00Z') -
      Date.parse(desde + 'T00:00:00Z')
    ) / 86400000 + 1;

    if (dias < 1) {
      return 'La fecha hasta no puede ser anterior a la fecha desde.';
    }

    if (dias > 366) {
      return 'El período de consulta no puede superar los 366 días.';
    }

    return '';
  }

  // ======================================================
  // CONSULTA GENERAL
  // ======================================================

  async consultar(pagina: number = 1): Promise<void> {
    if (this.cargando || !this.puedeConsultar || this.destruido) return;

    this.errorConsulta = this.validarFiltro();
    this.resultado = null;

    if (this.errorConsulta) return;

    this.cargando = true;
    const solicitud: ConsultaServiciosDTIFiltro = {
      ...this.filtro,
      paginaActual: pagina,
    };

    try {
      const respuesta = await firstValueFrom(
        this.wsdl.consultarServicios(solicitud)
      );

      if (this.destruido) return;

      const datos = respuesta.dato as ConsultaServiciosDTIResultado | null;

      if (
        respuesta.code !== '200' ||
        !datos ||
        !Array.isArray(datos.filas) ||
        !Array.isArray(datos.personas)
      ) {
        this.errorConsulta = respuesta.message ||
          'No fue posible consultar los servicios.';
        return;
      }

      this.resultado = datos;
      this.personas = datos.personas;
      this.filtro.paginaActual = datos.paginaActual;

      // El servidor limita la página si una rectificación simultánea
      // redujo las asignaciones. No se altera el filtro solicitado.
    } catch (error: any) {
      if (this.destruido) return;

      if (error?.status === 401 || error?.status === 403) {
        this.personas = [];
        this.errorConsulta = 'No tiene permiso para realizar esta consulta.';
      } else {
        this.errorConsulta = error?.error?.message ||
          'No fue posible establecer la consulta con el servidor.';
      }
    } finally {
      this.cargando = false;
    }
  }

  irPagina(pagina: number): void {
    if (this.cargando || !this.resultado ||
        pagina < 1 || pagina > this.resultado.totalPaginas ||
        pagina === this.resultado.paginaActual) return;

    void this.consultar(pagina);
  }

  cambiarTamanoPagina(valor: number): void {
    if (this.cargando) return;

    this.filtro.tamanoPagina = valor;
    this.invalidarResultado();
    void this.consultar(1);
  }

  // ======================================================
  // PRESENTACION
  // ======================================================

  nombrePersonal(personal: ConsultaPersonalDTI | ConsultaServicioDTIFila): string {
    const jerarquia = personal.jerarquiaPersonal || '';
    const plaza = personal.plazaPersonal ? 'Pza. N.° ' + personal.plazaPersonal : '';
    const nombre = [personal.apellidoPersonal, personal.nombrePersonal]
      .filter(Boolean).join(', ');

    return [jerarquia, plaza, nombre].filter(Boolean).join(' ');
  }

  nombreReemplazado(id: number | null): string {
    if (!id) return 'Sin referencia';
    const persona = this.personas.find(item => item.idPersonal === id);
    if (!persona) return 'Personal N.° ' + id;
    return [persona.apellidoPersonal, persona.nombrePersonal]
      .filter(Boolean).join(', ');
  }

  fechaVisible(fecha: string): string {
    const partes = (fecha || '').substring(0, 10).split('-');
    return partes.length === 3
      ? partes[2] + '/' + partes[1] + '/' + partes[0]
      : '—';
  }

  franjaVisible(turno: string | null): string {
    if (turno === 'MANANA') return 'MAÑANA';
    if (turno === 'TARDE') return 'TARDE';
    return 'SIN FRANJA';
  }

  horarioVisible(fila: ConsultaServicioDTIFila): string {
    const desde = fila.horaDesde ? fila.horaDesde.substring(0, 5) : '';
    const hasta = fila.horaHasta ? fila.horaHasta.substring(0, 5) : '';

    if (!desde && !hasta) return 'Sin horario informado';
    if (!desde) {
      return 'Hasta ' + hasta + (fila.finalizaDiaSiguiente ? ' (DÍA SIGUIENTE)' : '');
    }
    if (!hasta) return desde + ' – SIN HORA DE FINALIZACIÓN';

    return desde + ' – ' + hasta +
      (fila.finalizaDiaSiguiente ? ' (DÍA SIGUIENTE)' : '');
  }

  trackByDetalle(index: number, fila: ConsultaServicioDTIFila): number {
    return fila.idDetalleServicio;
  }

  volver(): void {
    this.navbarService.setModo('personal');
    void this.router.navigate(['/pages/reportes_personal']);
  }
}
