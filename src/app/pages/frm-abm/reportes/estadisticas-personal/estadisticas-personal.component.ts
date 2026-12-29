import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { Utils } from 'src/app/utils/utils';
import { NavbarService } from 'src/app/services/navbar.service';
import { EstadisticasPersonalService } from 'src/app/services/componentes/estadisticas-personal.service';
import {
  EstadisticasPersonalDTIFiltro,
  EstadisticasPersonalDTIResultado,
  EstadisticaPersonalIdentidad,
  EstadisticaPersonalFila,
  EstadisticaPersonalMes,
  EstadisticaPersonalTotales,
} from 'src/app/modelos/componentes/estadisticasPersonalDTI';

@Component({
  selector: 'app-estadisticas-personal',
  templateUrl: './estadisticas-personal.component.html',
  styleUrls: ['./estadisticas-personal.component.scss'],
})
export class EstadisticasPersonalComponent implements OnInit, OnDestroy {
  rol = '';
  cargando = false;
  errorConsulta = '';

  filtro: EstadisticasPersonalDTIFiltro = {
    fechaDesde: '',
    fechaHasta: '',
    idPersonal: null,
  };

  personas: EstadisticaPersonalIdentidad[] = [];
  resultado: EstadisticasPersonalDTIResultado | null = null;
  expandido: number | null = null;

  resumen = {
    personas: 0,
    personasConServicios: 0,
    servicios: 0,
    minutos: 0,
    sinDuracion: 0,
  };

  private destruido = false;
  private readonly meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ];

  constructor(
    private wsdl: EstadisticasPersonalService,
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

    this.establecerPeriodo('MES');
    if (this.puedeConsultar) void this.consultar();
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

  establecerPeriodo(periodo: 'MES' | 'ANTERIOR' | 'ANIO'): void {
    if (this.cargando) return;

    const hoy = new Date();
    const anio = hoy.getFullYear();
    const mes = hoy.getMonth();

    if (periodo === 'ANTERIOR') {
      this.filtro.fechaDesde = this.fechaISO(new Date(anio, mes - 1, 1));
      this.filtro.fechaHasta = this.fechaISO(new Date(anio, mes, 0));
    } else {
      this.filtro.fechaDesde = this.fechaISO(
        new Date(anio, periodo === 'ANIO' ? 0 : mes, 1)
      );
      this.filtro.fechaHasta = this.fechaISO(hoy);
    }

    this.filtro.idPersonal = null;
    this.personas = [];
    this.invalidarResultado();
  }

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
    this.expandido = null;
    this.errorConsulta = '';
  }

  limpiar(): void {
    if (this.cargando || !this.puedeConsultar) return;
    this.establecerPeriodo('MES');
    void this.consultar();
  }

  private fechaValida(valor: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor) || valor < '1900-01-01') {
      return false;
    }
    const fecha = new Date(valor + 'T00:00:00Z');
    return Number.isFinite(fecha.getTime()) &&
      fecha.toISOString().slice(0, 10) === valor;
  }

  private validarFiltro(): string {
    const { fechaDesde, fechaHasta, idPersonal } = this.filtro;

    if (!this.fechaValida(fechaDesde) || !this.fechaValida(fechaHasta)) {
      return 'Seleccione fechas válidas.';
    }
    const dias = (Date.parse(fechaHasta + 'T00:00:00Z') -
      Date.parse(fechaDesde + 'T00:00:00Z')) / 86400000 + 1;

    if (dias < 1) return 'La fecha hasta no puede ser anterior a la fecha desde.';
    if (dias > 366) return 'El período de consulta no puede superar los 366 días.';
    if (idPersonal !== null && (!Number.isInteger(idPersonal) || idPersonal <= 0)) {
      return 'Seleccione un integrante válido.';
    }
    return '';
  }

  async consultar(): Promise<void> {
    if (this.cargando || !this.puedeConsultar || this.destruido) return;

    this.invalidarResultado();
    this.errorConsulta = this.validarFiltro();
    if (this.errorConsulta) return;

    this.cargando = true;

    try {
      const respuesta = await firstValueFrom(this.wsdl.consultar({ ...this.filtro }));
      if (this.destruido) return;

      const datos = respuesta.dato as EstadisticasPersonalDTIResultado | null;
      if (respuesta.code !== '200' || !datos ||
          !Array.isArray(datos.personas) || !Array.isArray(datos.filas) ||
          datos.filas.some(fila => !Array.isArray(fila.meses))) {
        this.errorConsulta = respuesta.message || 'No fue posible obtener las estadísticas.';
        return;
      }

      this.resultado = datos;
      this.personas = datos.personas;
      this.resumen = datos.filas.reduce((r, fila) => ({
        personas: r.personas + 1,
        personasConServicios: r.personasConServicios + (fila.totalServicios > 0 ? 1 : 0),
        servicios: r.servicios + fila.totalServicios,
        minutos: r.minutos + fila.minutosProgramados,
        sinDuracion: r.sinDuracion + fila.sinDuracion,
      }), { personas: 0, personasConServicios: 0, servicios: 0, minutos: 0, sinDuracion: 0 });

      // Con un solo integrante, mostrar directamente el detalle mensual.
      this.expandido = datos.filas.length === 1 ? datos.filas[0].idPersonal : null;
    } catch (error: any) {
      if (this.destruido) return;

      if (error?.status === 401 || error?.status === 403) {
        this.personas = [];
        this.errorConsulta = 'No tiene permiso para consultar este reporte.';
      } else {
        this.errorConsulta = error?.error?.message ||
          'No fue posible establecer comunicación con el servidor.';
      }
    } finally {
      this.cargando = false;
    }
  }

  alternarDetalle(idPersonal: number): void {
    this.expandido = this.expandido === idPersonal ? null : idPersonal;
  }

  nombrePersonal(persona: EstadisticaPersonalIdentidad): string {
    const nombre = [persona.apellidoPersonal, persona.nombrePersonal]
      .filter(Boolean).join(', ') || 'Personal N.° ' + persona.idPersonal;

    return [persona.jerarquiaPersonal,
      persona.plazaPersonal ? 'Pza. N.° ' + persona.plazaPersonal : '',
      nombre].filter(Boolean).join(' ');
  }

  fechaVisible(fecha: string): string {
    const partes = fecha.substring(0, 10).split('-');
    return partes.length === 3 ? partes[2] + '/' + partes[1] + '/' + partes[0] : '—';
  }

  horas(minutos: number): string {
    return Math.floor(minutos / 60) + ' h ' +
      String(minutos % 60).padStart(2, '0') + ' min';
  }

  mesVisible(periodo: EstadisticaPersonalMes): string {
    return (this.meses[periodo.mes - 1] || 'Mes ' + periodo.mes) + ' ' + periodo.anio;
  }

  porcentaje(cantidad: number, total: number): number {
    return total > 0 ? Math.min(100, Math.max(0, cantidad * 100 / total)) : 0;
  }

  distribucion(fila: EstadisticaPersonalTotales): {
    label: string; cantidad: number; color: string;
  }[] {
    const items = [
      { label: 'Habituales', cantidad: fila.habituales, color: 'bg-primary' },
      { label: 'Turnos', cantidad: fila.turnos, color: 'bg-success' },
      { label: 'Especiales', cantidad: fila.especiales, color: 'bg-warning' },
    ];
    if (fila.otros > 0) items.push({ label: 'Otros', cantidad: fila.otros, color: 'bg-secondary' });
    return items;
  }

  trackPersona(index: number, persona: EstadisticaPersonalFila): number {
    return persona.idPersonal;
  }

  trackMes(index: number, mes: EstadisticaPersonalMes): string {
    return mes.anio + '-' + mes.mes;
  }

  volver(): void {
    this.navbarService.setModo('personal');
    void this.router.navigate(['/pages/reportes_personal']);
  }
}
