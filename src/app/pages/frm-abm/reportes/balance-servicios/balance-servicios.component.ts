import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { Utils } from 'src/app/utils/utils';
import { NavbarService } from 'src/app/services/navbar.service';
import { BalanceServiciosService } from 'src/app/services/componentes/balance-servicios.service';
import {
  BalanceServiciosDTIFiltro,
  BalanceServiciosDTIResultado,
  BalanceServicioFila,
  MetricaBalance,
  ModoBalance,
} from 'src/app/modelos/componentes/balanceServiciosDTI';

interface ComparacionBalance {
  persona: BalanceServicioFila;
  valor: number | null;
  motivo: string;
  diferencia: number | null;
  ancho: number;
}

@Component({
  selector: 'app-balance-servicios',
  templateUrl: './balance-servicios.component.html',
  styleUrls: ['./balance-servicios.component.scss'],
})
export class BalanceServiciosComponent implements OnInit, OnDestroy {
  rol = '';
  cargando = false;
  errorConsulta = '';
  filtro: BalanceServiciosDTIFiltro = { fechaDesde: '', fechaHasta: '' };

  resultado: BalanceServiciosDTIResultado | null = null;
  metrica: MetricaBalance = 'turnos';
  modo: ModoBalance = 'TOTAL';
  soloActivos = true;

  readonly metricas: { valor: MetricaBalance; label: string }[] = [
    { valor: 'totalServicios', label: 'Total de servicios' },
    { valor: 'habituales', label: 'Servicios habituales' },
    { valor: 'turnos', label: 'Turnos' },
    { valor: 'especiales', label: 'Servicios especiales' },
    { valor: 'reemplazos', label: 'Reemplazos' },
    { valor: 'minutosProgramados', label: 'Horas programadas' },
  ];

  filas: BalanceServicioFila[] = [];
  comparacion: ComparacionBalance[] = [];
  promedio: number | null = null;
  personasIncluidas = 0;
  totalServicios = 0;
  totalTurnos = 0;
  totalEspeciales = 0;
  sinDuracion = 0;
  private destruido = false;

  constructor(
    private wsdl: BalanceServiciosService,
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
    return fecha.getFullYear() + '-' +
      String(fecha.getMonth() + 1).padStart(2, '0') + '-' +
      String(fecha.getDate()).padStart(2, '0');
  }

  establecerPeriodo(periodo: 'MES' | 'ANTERIOR' | 'ANIO'): void {
    if (this.cargando) return;
    const hoy = new Date();
    const y = hoy.getFullYear();
    const m = hoy.getMonth();
    this.filtro.fechaDesde = this.fechaISO(
      new Date(y, periodo === 'ANIO' ? 0 : periodo === 'ANTERIOR' ? m - 1 : m, 1)
    );
    this.filtro.fechaHasta = this.fechaISO(
      periodo === 'ANTERIOR' ? new Date(y, m, 0) : hoy
    );
    this.invalidarResultado();
  }

  cambiarFecha(campo: 'fechaDesde' | 'fechaHasta', valor: string): void {
    if (this.cargando) return;
    this.filtro[campo] = valor;
    this.invalidarResultado();
  }

  private invalidarResultado(): void {
    this.resultado = null;
    this.errorConsulta = '';
    this.actualizarComparacion();
  }

  limpiar(): void {
    if (this.cargando || !this.puedeConsultar) return;
    this.metrica = 'turnos';
    this.modo = 'TOTAL';
    this.soloActivos = true;
    this.establecerPeriodo('MES');
    void this.consultar();
  }

  private fechaValida(valor: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor) || valor < '1900-01-01') return false;
    const fecha = new Date(valor + 'T00:00:00Z');
    return Number.isFinite(fecha.getTime()) &&
      fecha.toISOString().slice(0, 10) === valor;
  }

  private validarFiltro(): string {
    const { fechaDesde, fechaHasta } = this.filtro;
    if (!this.fechaValida(fechaDesde) || !this.fechaValida(fechaHasta))
      return 'Seleccione fechas válidas.';
    const dias = (Date.parse(fechaHasta + 'T00:00:00Z') -
      Date.parse(fechaDesde + 'T00:00:00Z')) / 86400000 + 1;
    if (dias < 1) return 'La fecha hasta no puede ser anterior a la fecha desde.';
    if (dias > 366) return 'El período de consulta no puede superar los 366 días.';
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
      const datos = respuesta.dato as BalanceServiciosDTIResultado | null;
      if (respuesta.code !== '200' || !datos || !Array.isArray(datos.filas)) {
        this.errorConsulta = respuesta.message || 'No fue posible consultar el balance.';
        return;
      }
      this.resultado = datos;
      this.actualizarComparacion();
    } catch (error: any) {
      if (this.destruido) return;
      this.errorConsulta = error?.status === 401 || error?.status === 403
        ? 'No tiene permiso para consultar este reporte.'
        : error?.error?.message || 'No fue posible establecer comunicación con el servidor.';
    } finally {
      this.cargando = false;
    }
  }

  cambiarMetrica(valor: MetricaBalance): void {
    this.metrica = valor;
    this.actualizarComparacion();
  }

  cambiarModo(valor: ModoBalance): void {
    this.modo = valor;
    this.actualizarComparacion();
  }

  cambiarPoblacion(soloActivos: boolean): void {
    this.soloActivos = soloActivos;
    this.actualizarComparacion();
  }

  private valorPersona(fila: BalanceServicioFila): { valor: number | null; motivo: string } {
    if (!this.resultado?.diasConPlanilla)
      return { valor: null, motivo: 'Sin planillas oficiales en el período.' };

    // Las horas parciales no entran como si fueran duraciones completas.
    if (this.metrica === 'minutosProgramados' && fila.sinDuracion > 0)
      return { valor: null, motivo: 'Tiene servicios sin duración determinada.' };

    const total = this.metrica === 'minutosProgramados'
      ? fila.minutosProgramados / 60 : fila[this.metrica];

    if (this.modo === 'TOTAL') {
      if (fila.diasUnidad === 0 && fila.totalServicios === 0)
        return { valor: null, motivo: 'Sin días de pertenencia en las planillas del período.' };
      return { valor: total, motivo: '' };
    }

    if (!fila.comparable || fila.diasDisponibles === null || fila.diasDisponibles <= 0)
      return { valor: null, motivo: fila.motivoNoComparable || 'Sin datos de disponibilidad suficientes.' };

    return { valor: total * 7 / fila.diasDisponibles, motivo: '' };
  }

  private actualizarComparacion(): void {
    this.filas = (this.resultado?.filas || []).filter(f => !this.soloActivos || f.activo);
    this.totalServicios = this.filas.reduce((s, f) => s + f.totalServicios, 0);
    this.totalTurnos = this.filas.reduce((s, f) => s + f.turnos, 0);
    this.totalEspeciales = this.filas.reduce((s, f) => s + f.especiales, 0);
    this.sinDuracion = this.filas.reduce((s, f) => s + f.sinDuracion, 0);

    const valores = this.filas.map(persona => ({ persona, ...this.valorPersona(persona) }));
    const validos = valores.filter(x => x.valor !== null).map(x => x.valor as number);
    this.personasIncluidas = validos.length;
    this.promedio = validos.length ? validos.reduce((s, v) => s + v, 0) / validos.length : null;
    const maximo = validos.reduce((m, x) => Math.max(m, x), 0);

    this.comparacion = valores.map(x => ({
      ...x,
      diferencia: x.valor === null || this.promedio === null ? null : x.valor - this.promedio,
      ancho: x.valor === null || maximo === 0 ? 0 : x.valor * 100 / maximo,
    }));
  }

  get etiquetaMetrica(): string {
    return this.metricas.find(x => x.valor === this.metrica)?.label || '';
  }

  get unidadComparacion(): string {
    const unidad = this.metrica === 'minutosProgramados' ? 'horas' : 'servicios';
    return this.modo === 'AJUSTADO' ? unidad + ' por 7 días disponibles' : unidad;
  }

  numero(valor: number | null): string {
    return valor === null ? '—' : valor.toLocaleString('es-AR', {
      minimumFractionDigits: 0, maximumFractionDigits: 2
    });
  }

  diferenciaVisible(valor: number | null): string {
    if (valor === null) return '—';
    const redondeado = Math.round(valor * 100) / 100;
    return (redondeado > 0 ? '+' : '') + this.numero(redondeado);
  }

  nombrePersonal(f: BalanceServicioFila): string {
    const nombre = [f.apellidoPersonal, f.nombrePersonal].filter(Boolean).join(', ') ||
      'Personal N.° ' + f.idPersonal;
    return [f.jerarquiaPersonal, f.plazaPersonal ? 'Pza. N.° ' + f.plazaPersonal : '', nombre]
      .filter(Boolean).join(' ');
  }

  fechaVisible(fecha: string): string {
    const p = fecha.slice(0, 10).split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : '—';
  }

  horas(minutos: number): string {
    return Math.floor(minutos / 60) + ' h ' + String(minutos % 60).padStart(2, '0') + ' min';
  }

  trackPersona(index: number, fila: BalanceServicioFila): number {
    return fila.idPersonal;
  }

  trackComparacion(index: number, fila: ComparacionBalance): number {
    return fila.persona.idPersonal;
  }

  volver(): void {
    this.navbarService.setModo('personal');
    void this.router.navigate(['/pages/reportes_personal']);
  }
}
