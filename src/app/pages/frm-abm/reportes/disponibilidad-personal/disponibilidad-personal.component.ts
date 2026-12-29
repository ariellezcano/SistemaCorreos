import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { Utils } from 'src/app/utils/utils';
import { NavbarService } from 'src/app/services/navbar.service';
import { DisponibilidadPersonalService } from 'src/app/services/componentes/disponibilidad-personal.service';
import {
  DisponibilidadPersonalDTIFiltro,
  DisponibilidadPersonalDTIResultado,
  DisponibilidadPersonaDTI,
  DisponibilidadServicioDTI,
  DisponibilidadDiaDTI,
  EstadoDisponibilidad,
} from 'src/app/modelos/componentes/disponibilidadPersonalDTI';

@Component({
  selector: 'app-disponibilidad-personal',
  templateUrl: './disponibilidad-personal.component.html',
  styleUrls: ['./disponibilidad-personal.component.scss'],
})
export class DisponibilidadPersonalComponent implements OnInit, OnDestroy {
  rol = '';
  cargando = false;
  errorConsulta = '';
  filtro: DisponibilidadPersonalDTIFiltro = { fecha: '', horizonte: 15 };

  resultado: DisponibilidadPersonalDTIResultado | null = null;
  estadoFiltro: EstadoDisponibilidad | '' = '';
  textoFiltro = '';
  expandido: number | null = null;
  filas: DisponibilidadPersonaDTI[] = [];

  disponibles = 0;
  licencias = 0;
  revisar = 0;
  reincorporaciones = 0;
  inicios = 0;
  maxEventos = 1;
  diasEventos: DisponibilidadDiaDTI[] = [];
  fondoGrafico = '#e9edf2';

  private destruido = false;

  constructor(
    private wsdl: DisponibilidadPersonalService,
    private router: Router,
    private navbarService: NavbarService
  ) {}

  ngOnInit(): void {
    this.navbarService.setModo('personal');
    try {
      const personal = JSON.parse(Utils.getSession('personal') || '{}');
      this.rol = String(personal.rol || '').trim().toUpperCase();
    } catch {
      this.rol = '';
    }
    this.filtro.fecha = this.fechaISO(new Date());
    if (this.puedeConsultar) void this.consultar();
  }

  ngOnDestroy(): void { this.destruido = true; }

  get puedeConsultar(): boolean {
    return ['DEVELOPER', 'MANAGER', 'ADMINISTRADOR'].includes(this.rol);
  }

  private fechaISO(fecha: Date): string {
    return fecha.getFullYear() + '-' +
      String(fecha.getMonth() + 1).padStart(2, '0') + '-' +
      String(fecha.getDate()).padStart(2, '0');
  }

  cambiarFecha(valor: string): void {
    if (this.cargando) return;
    this.filtro.fecha = valor;
    this.invalidar();
  }

  cambiarHorizonte(valor: number): void {
    if (this.cargando) return;
    this.filtro.horizonte = valor;
    this.invalidar();
  }

  hoy(): void {
    if (this.cargando || !this.puedeConsultar) return;
    this.filtro.fecha = this.fechaISO(new Date());
    void this.consultar();
  }

  private invalidar(): void {
    this.resultado = null;
    this.filas = [];
    this.expandido = null;
    this.errorConsulta = '';
    this.disponibles = this.licencias = this.revisar = 0;
    this.reincorporaciones = this.inicios = 0;
    this.maxEventos = 1;
    this.diasEventos = [];
    this.fondoGrafico = '#e9edf2';
  }

  async consultar(): Promise<void> {
    if (this.cargando || !this.puedeConsultar || this.destruido) return;
    this.invalidar();
    this.estadoFiltro = '';
    this.textoFiltro = '';

    const fecha = this.filtro.fecha;
    const d = new Date(fecha + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha < '1900-01-01' ||
        !Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== fecha ||
        fecha > '9999-11-30') {
      this.errorConsulta = 'Seleccione una fecha válida.';
      return;
    }
    if (!Number.isInteger(this.filtro.horizonte) || this.filtro.horizonte < 1 || this.filtro.horizonte > 30) {
      this.errorConsulta = 'Seleccione un horizonte de 1 a 30 días.';
      return;
    }

    this.cargando = true;
    try {
      const respuesta = await firstValueFrom(this.wsdl.consultar({ ...this.filtro }));
      if (this.destruido) return;

      const datos = respuesta.dato as DisponibilidadPersonalDTIResultado | null;
      if (respuesta.code !== '200' || !datos || !Array.isArray(datos.filas) ||
          !Array.isArray(datos.eventos) || !Array.isArray(datos.dias) ||
          datos.filas.some(f => !Array.isArray(f.licencias) ||
            !Array.isArray(f.servicios) || !Array.isArray(f.gruposActuales) ||
            !['DISPONIBLE', 'LICENCIA', 'REVISAR'].includes(f.estado))) {
        this.errorConsulta = respuesta.message || 'No fue posible obtener la disponibilidad.';
        return;
      }

      this.resultado = datos;
      this.disponibles = datos.filas.filter(f => f.estado === 'DISPONIBLE').length;
      this.licencias = datos.filas.filter(f => f.estado === 'LICENCIA').length;
      this.revisar = datos.filas.filter(f => f.estado === 'REVISAR').length;
      this.inicios = datos.eventos.filter(e => e.tipo === 'INICIO').length;
      this.reincorporaciones = datos.eventos.filter(e => e.tipo === 'REINCORPORACION').length;
      this.diasEventos = datos.dias.filter(x => x.inicios > 0 || x.reincorporaciones > 0);
      this.maxEventos = datos.dias.reduce((m, x) => Math.max(m, x.inicios, x.reincorporaciones), 1);

      if (datos.filas.length > 0) {
        const a = this.porcentaje(this.disponibles);
        const b = this.porcentaje(this.disponibles + this.licencias);
        this.fondoGrafico = 'conic-gradient(#198754 0% ' + a +
          '%, #dc3545 ' + a + '% ' + b + '%, #d97706 ' + b + '% 100%)';
      }
      this.filtrar();
    } catch (error: any) {
      if (this.destruido) return;
      this.errorConsulta = error?.status === 401 || error?.status === 403
        ? 'No tiene permiso para consultar este reporte.'
        : error?.error?.message || 'No fue posible establecer comunicación con el servidor.';
    } finally {
      this.cargando = false;
    }
  }

  cambiarEstado(valor: EstadoDisponibilidad | ''): void {
    this.estadoFiltro = valor;
    this.filtrar();
  }

  buscar(valor: string): void {
    this.textoFiltro = valor;
    this.filtrar();
  }

  private normalizar(valor: string): string {
    return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
  }

  private filtrar(): void {
    const texto = this.normalizar(this.textoFiltro);
    this.filas = (this.resultado?.filas || []).filter(f =>
      (!this.estadoFiltro || f.estado === this.estadoFiltro) &&
      (!texto || this.normalizar(this.nombrePersonal(f)).includes(texto) ||
        this.normalizar(f.gruposActuales.join(' ')).includes(texto)));
    this.expandido = null;
  }

  alternar(id: number): void {
    this.expandido = this.expandido === id ? null : id;
  }

  nombrePersonal(f: DisponibilidadPersonaDTI): string {
    const nombre = [f.apellidoPersonal, f.nombrePersonal].filter(Boolean).join(', ') ||
      'Personal N.° ' + f.idPersonal;
    return [f.jerarquiaPersonal, f.plazaPersonal ? 'Pza. N.° ' + f.plazaPersonal : '', nombre]
      .filter(Boolean).join(' ');
  }

  estadoVisible(estado: EstadoDisponibilidad): string {
    return estado === 'DISPONIBLE' ? 'Sin licencia registrada'
      : estado === 'LICENCIA' ? 'De licencia' : 'Revisar';
  }

  claseEstado(estado: EstadoDisponibilidad): string {
    return estado === 'DISPONIBLE' ? 'bg-success'
      : estado === 'LICENCIA' ? 'bg-danger' : 'bg-warning text-dark';
  }

  fechaVisible(fecha: string | null): string {
    const p = (fecha || '').slice(0, 10).split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : '—';
  }

  tiposLicencia(fila: DisponibilidadPersonaDTI): string {
    return [...new Set(fila.licencias.map(l => l.tipoLicencia || 'Sin tipo'))].join(' / ') || '—';
  }

  horario(s: DisponibilidadServicioDTI): string {
    const inicio = s.horaDesde ? s.horaDesde.slice(0, 5) : 'Sin inicio determinado';
    const fin = s.horaHasta ? s.horaHasta.slice(0, 5) : 'Sin finalización determinada';
    return inicio + ' a ' + fin +
      (s.finalizaDiaSiguiente && s.horaHasta ? ' (DÍA SIGUIENTE)' : '');
  }

  esContinuacion(s: DisponibilidadServicioDTI): boolean {
    return !!this.resultado && s.fecha.slice(0, 10) < this.resultado.fecha.slice(0, 10);
  }

  porcentaje(cantidad: number): number {
    const total = this.resultado?.filas.length || 0;
    return total ? cantidad * 100 / total : 0;
  }

  anchoEventos(cantidad: number): number {
    return cantidad * 100 / this.maxEventos;
  }

  trackPersona(index: number, f: DisponibilidadPersonaDTI): number {
    return f.idPersonal;
  }

  volver(): void {
    this.navbarService.setModo('personal');
    void this.router.navigate(['/pages/reportes_personal']);
  }
}
