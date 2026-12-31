import { ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Utils } from 'src/app/utils/utils';
import { NavbarService } from 'src/app/services/navbar.service';
import { PlanillaAnualLicenciasService } from 'src/app/services/componentes/planilla-anual-licencias.service';
import {
  PlanillaAnualCelda, PlanillaAnualDia, PlanillaAnualLicenciasDTI, PlanillaAnualPersona,
} from 'src/app/modelos/componentes/planillaAnualLicenciasDTI';

interface MesPlanilla {
  numero: number;
  nombre: string;
  dias: PlanillaAnualDia[];
  feriados: string[];
}
interface BloqueTurno { dia: PlanillaAnualDia; cantidad: number; }
interface SeccionPlanilla {
  titulo: string;
  filas: PlanillaAnualPersona[];
}

@Component({
  selector: 'app-planilla-anual-licencias',
  templateUrl: './planilla-anual-licencias.component.html',
  styleUrls: ['./planilla-anual-licencias.component.scss'],
})
export class PlanillaAnualLicenciasComponent implements OnInit, OnDestroy {
  @ViewChild('contenedorPlanilla') contenedorPlanilla?: ElementRef<HTMLDivElement>;
  rol = '';
  anio = new Date().getFullYear();
  fechaHoy = this.fechaLocalISO(new Date());
  cargando = false;
  errorConsulta = '';
  resultado: PlanillaAnualLicenciasDTI | null = null;
  meses: MesPlanilla[] = [];
  dias: PlanillaAnualDia[] = [];
  bloquesTurnos: BloqueTurno[] = [];
  secciones: SeccionPlanilla[] = [];
  mesSeleccionado = 0;
  detalle: { persona: string; fecha: string; celda: PlanillaAnualCelda } | null = null;
  advertenciasPersonales: { nombre: string; texto: string }[] = [];
  private destruido = false;

  readonly nombresMeses = [
    'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
    'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
  ];

  constructor(private wsdl: PlanillaAnualLicenciasService,
    private router: Router, private navbarService: NavbarService,
    private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.navbarService.setModo('personal');
    this.fechaHoy = this.fechaLocalISO(new Date());
    this.anio = Number(this.fechaHoy.slice(0, 4));
    try {
      this.rol = String(JSON.parse(Utils.getSession('personal') || '{}').rol || '').trim().toUpperCase();
    } catch { this.rol = ''; }
    if (this.puedeConsultar) void this.consultar();
  }

  ngOnDestroy(): void { this.destruido = true; }

  get puedeConsultar(): boolean {
    return ['DEVELOPER', 'MANAGER', 'ADMINISTRADOR'].includes(this.rol);
  }
  cambiarAnio(anio: number): void {
    if (this.cargando) return;
    this.anio = anio;
    this.limpiar();
  }
  private limpiar(): void {
    this.resultado = null;
    this.dias = [];
    this.bloquesTurnos = [];
    this.meses = [];
    this.secciones = [];
    this.detalle = null;
    this.advertenciasPersonales = [];
    this.errorConsulta = '';
    this.mesSeleccionado = 0;
  }
  async consultar(): Promise<void> {
    if (this.cargando || this.destruido || !this.puedeConsultar) return;
    const anio = Number(this.anio);
    this.fechaHoy = this.fechaLocalISO(new Date());
    this.limpiar();
    if (!Number.isInteger(anio) || anio < 1900 || anio > 9998) {
      this.errorConsulta = 'Seleccione un año válido.';
      return;
    }
    this.cargando = true;
    try {
      const respuesta = await firstValueFrom(this.wsdl.consultar(anio));
      if (this.destruido) return;
      if (String(respuesta.code) !== '200' || !respuesta.dato) {
        this.errorConsulta = respuesta.message || 'No fue posible consultar la planilla.';
        return;
      }
      this.resultado = respuesta.dato;
      this.dias = this.resultado.dias;
      for (const dia of this.dias) {
        const anterior = this.bloquesTurnos[this.bloquesTurnos.length - 1];
        if (anterior && dia.dia !== 1 && dia.turno &&
            anterior.dia.turno === dia.turno && anterior.dia.observacion === dia.observacion) {
          anterior.cantidad++;
        } else {
          this.bloquesTurnos.push({ dia, cantidad: 1 });
        }
      }
      this.meses = this.nombresMeses.map((nombre, i) => {
        const dias = this.dias.filter(d => d.mes === i + 1);
        return { numero: i + 1, nombre, dias, feriados: dias
          .filter(d => d.inhabil)
          .map(d => d.dia + ' - ' + (d.feriado || 'Día inhábil')) };
      });
      // Conservar el orden jerárquico que devuelve la API.
      // El personal contratado es el administrativo: no se crea una
      // segunda sección administrativa ni una fila vacía.
      const contratados = this.resultado.personas.filter(p =>
        p.seccion === 'CONTRATADO' || this.jerarquiaNormalizada(p.jerarquia) === 'CONTRATADO'
      );
      const idsContratados = new Set(contratados.map(p => p.idPersonal));
      const resto = this.resultado.personas.filter(p => !idsContratados.has(p.idPersonal));
      this.secciones = [
        { titulo: 'PERSONAL POLICIAL', filas: resto.filter(p => p.seccion === 'POLICIAL') },
      ];
      const otros = resto.filter(p => p.seccion !== 'POLICIAL');
      if (otros.length) this.secciones.push({ titulo: 'PERSONAL SIN CLASIFICAR', filas: otros });
      if (contratados.length) this.secciones.push({ titulo: 'PERSONAL CONTRATADO', filas: contratados });
      for (const p of this.resultado.personas) {
        for (const texto of p.advertencias) {
          this.advertenciasPersonales.push({ nombre: this.nombre(p), texto });
        }
        const solapadas = Object.values(p.celdas).filter(c => c.tipo === 'SOLAPADA').length;
        if (solapadas) this.advertenciasPersonales.push({
          nombre: this.nombre(p), texto: solapadas + ' días con períodos superpuestos.'
        });
      }
    } catch (err: any) {
      if (!this.destruido) this.errorConsulta = err?.error?.message || 'No fue posible consultar la planilla.';
    } finally {
      if (!this.destruido) this.cargando = false;
    }

    // Ejecutar una sola vez por consulta exitosa, no en cada ciclo de Angular.
    if (!this.destruido && this.resultado && !this.errorConsulta) {
      this.posicionarInicial();
    }
  }
  // Fecha local del navegador. Evita el desplazamiento de día por UTC.
  private fechaLocalISO(fecha: Date): string {
    return fecha.getFullYear() + '-' +
      String(fecha.getMonth() + 1).padStart(2, '0') + '-' +
      String(fecha.getDate()).padStart(2, '0');
  }

  private posicionarInicial(): void {
    const hoy = this.dias.find(d => d.fecha === this.fechaHoy);

    // Solo el calendario del año actual contiene la fecha de hoy.
    this.mesSeleccionado = hoy ? hoy.mes : 0;

    // El calendario está dentro de *ngIf. Renderizarlo antes de medir
    // los encabezados y las columnas fijas.
    this.cdr.detectChanges();

    if (hoy) this.desplazarFecha(hoy.fecha);
    else {
      const div = this.contenedorPlanilla?.nativeElement;
      if (div) div.scrollLeft = 0;
    }
  }

  private desplazarFecha(fecha: string): void {
    const div = this.contenedorPlanilla?.nativeElement;
    if (!div) return;

    const celda = div.querySelector<HTMLElement>(
      '.fila-numero [data-fecha="' + fecha + '"]'
    );
    const fija = div.querySelector<HTMLElement>('.fila-numero .fija-prox');
    if (!celda || !fija) return;

    // Posiciona el día al lado del bloque fijo, sin desplazar la página.
    // Al final de diciembre, limita el desplazamiento al ancho disponible.
    const destino = div.scrollLeft + celda.getBoundingClientRect().left -
      fija.getBoundingClientRect().right;
    const maximo = Math.max(0, div.scrollWidth - div.clientWidth);
    div.scrollLeft = Math.max(0, Math.min(destino, maximo));
  }

  async irHoy(): Promise<void> {
    if (this.cargando || this.destruido || !this.puedeConsultar) return;
    this.fechaHoy = this.fechaLocalISO(new Date());

    const anioHoy = Number(this.fechaHoy.slice(0, 4));
    if (!this.resultado || Number(this.resultado.anio) !== anioHoy) {
      this.anio = anioHoy;
      await this.consultar();
      return;
    }

    const hoy = this.dias.find(d => d.fecha === this.fechaHoy);
    if (hoy) {
      this.mesSeleccionado = hoy.mes;
      this.desplazarFecha(hoy.fecha);
    }
  }

  irMes(mes: number): void {
    this.mesSeleccionado = Number(mes);
    const div = this.contenedorPlanilla?.nativeElement;
    if (!div) return;
    if (this.mesSeleccionado === 0) {
      div.scrollLeft = 0;
      return;
    }
    const dia = this.dias.find(d => d.mes === this.mesSeleccionado && d.dia === 1);
    if (dia) this.desplazarFecha(dia.fecha);
  }
  private jerarquiaNormalizada(jerarquia: string | null | undefined): string {
    return String(jerarquia ?? '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[.°ºª]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private plazaVisible(p: PlanillaAnualPersona): string {
    const jerarquia = this.jerarquiaNormalizada(p.jerarquia);

    // Los jefes, oficiales y contratados no poseen número de plaza.
    if (!/^(?:(?:SUBOFICIAL|SARGENTO|CABO)(?:\s|$)|(?:AGENTE|PERSONAL DE TROPA)$)/.test(jerarquia)) {
      return '';
    }

    // La API puede devolver plaza como cadena, incluso "0".
    // Mostrar solo una plaza numérica, positiva y sin prefijos repetidos.
    const plaza = String(p.plaza ?? '').trim().toUpperCase()
      .replace(/^(?:PLAZA|PZA)\.?\s*/, '')
      .replace(/^N[.°ºª]*\s*/, '')
      .trim();

    const digitos = /^[0-9]{1,3}(?:\.[0-9]{3})+$/.test(plaza)
      ? plaza.replace(/\./g, '') : plaza;
    if (!/^[0-9]+$/.test(digitos)) return '';

    const numero = Number(digitos);
    return Number.isInteger(numero) && numero > 0 && numero <= 2147483647
      ? 'Pza. N.° ' + plaza : '';
  }

  nombre(p: PlanillaAnualPersona): string {
    return [
      p.jerarquia, this.plazaVisible(p),
      (p.apellido + ', ' + p.nombre).trim(),
    ].filter(Boolean).join(' ');
  }
  saldoDetalle(p: PlanillaAnualPersona): string {
    return p.saldos.map(s => s.tipo + ' ' + s.anio + ': ' + s.diasDisponibles +
      ' de ' + s.totalDias + ' días disponibles' +
      (s.tipo === 'ANUAL' ? ' / viaje disponible: ' + s.diasViajeDisponibles : '')).join('\n')
      || 'Sin licencia anual o de invierno registrada.';
  }
  claseGrupo(grupo: number | null): string {
    return grupo !== null && [1, 2, 3].includes(grupo) ? 'grupo-' + grupo : '';
  }
  claseDia(d: PlanillaAnualDia): string {
    return [this.claseGrupo(d.grupo), d.dia === 1 ? 'inicio-mes' : '',
      d.turno === '!' ? 'rotacion-conflicto' : '', d.turno === 'X' ? 'rotacion-anulada' : '',
      (d.inhabil || d.finSemana) && d.grupo === null ? 'no-laboral' : ''].filter(Boolean).join(' ');
  }
  claseCelda(p: PlanillaAnualPersona, d: PlanillaAnualDia): string {
    const c = p.celdas[d.fecha];
    return this.claseDia(d) + (c ? ' licencia-' + c.tipo.toLowerCase() : '');
  }
  tituloDia(d: PlanillaAnualDia): string {
    return [d.fecha === this.fechaHoy ? 'Hoy' : '', d.fecha, d.feriado, d.observacion].filter(Boolean).join(' | ');
  }
  tituloCelda(p: PlanillaAnualPersona, d: PlanillaAnualDia): string {
    return [this.tituloDia(d), p.celdas[d.fecha]?.detalle].filter(Boolean).join(' | ');
  }
  abrirDetalle(p: PlanillaAnualPersona, d: PlanillaAnualDia): void {
    const c = p.celdas[d.fecha];
    this.detalle = c ? { persona: this.nombre(p), fecha: d.fecha, celda: c } : null;
  }
  trackPersona(_: number, p: PlanillaAnualPersona): number { return p.idPersonal; }
  trackDia(_: number, d: PlanillaAnualDia): string { return d.fecha; }
  volver(): void {
    this.navbarService.setModo('personal');
    void this.router.navigate(['/pages/reportes_personal']);
  }
}
