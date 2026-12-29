import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { NavbarService } from 'src/app/services/navbar.service';
import { Utils } from 'src/app/utils/utils';
import { ReporteLicenciasService } from 'src/app/services/componentes/reporte-licencias.service';
import {
  ReporteLicenciasDTIFiltro,
  ReporteLicenciasDTIResultado,
  ReporteLicenciasPersonal,
  ReporteLicenciaDTIFila,
  ReporteLicenciaDTIPeriodo,
} from 'src/app/modelos/componentes/reporteLicenciasDTI';

@Component({
  selector: 'app-reporte-licencias',
  templateUrl: './reporte-licencias.component.html',
  styleUrls: ['./reporte-licencias.component.scss'],
})
export class ReporteLicenciasComponent implements OnInit, OnDestroy {
  rol = '';
  cargando = false;
  errorConsulta = '';
  licenciaExpandida: number | null = null;

  filtro: ReporteLicenciasDTIFiltro = this.crearFiltro();

  personas: ReporteLicenciasPersonal[] = [];
  tipos: string[] = [];
  estados: string[] = [];
  resultado: ReporteLicenciasDTIResultado | null = null;

  private destruido = false;

  constructor(
    private wsdl: ReporteLicenciasService,
    private router: Router,
    private navbarService: NavbarService,
  ) {}

  ngOnInit(): void {
    this.navbarService.setModo('personal');

    try {
      const personal = JSON.parse(Utils.getSession('personal') || '{}');
      this.rol = String(personal.rol || '').trim().toUpperCase();
    } catch {
      this.rol = '';
    }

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

  private crearFiltro(): ReporteLicenciasDTIFiltro {
    return {
      anio: new Date().getFullYear(),
      idPersonal: null,
      tipoLicencia: '',
      estado: '',
      saldo: '',
      paginaActual: 1,
      tamanoPagina: 25,
    };
  }

  cambiarAnio(valor: number | null): void {
    if (this.cargando) return;

    this.filtro.anio = valor;
    this.filtro.idPersonal = null;
    this.filtro.tipoLicencia = '';
    this.filtro.estado = '';
    this.personas = [];
    this.tipos = [];
    this.estados = [];

    this.invalidarResultado();
  }

  invalidarResultado(): void {
    if (this.cargando) return;
    this.resultado = null;
    this.licenciaExpandida = null;
    this.errorConsulta = '';
    this.filtro.paginaActual = 1;
  }

  limpiar(): void {
    if (this.cargando || !this.puedeConsultar) return;
    this.filtro = this.crearFiltro();
    this.personas = [];
    this.tipos = [];
    this.estados = [];
    this.invalidarResultado();
    void this.consultar(1);
  }

  async consultar(pagina: number = 1): Promise<void> {
    if (this.cargando || !this.puedeConsultar || this.destruido) return;

    this.resultado = null;
    this.licenciaExpandida = null;
    this.errorConsulta = '';

    const anio = this.filtro.anio;
    if (anio === null || !Number.isInteger(anio) || anio < 1900 || anio > 9999) {
      this.errorConsulta = 'Seleccione un año válido.';
      return;
    }

    this.cargando = true;

    try {
      const solicitud: ReporteLicenciasDTIFiltro = {
        ...this.filtro,
        paginaActual: pagina,
      };

      const respuesta = await firstValueFrom(this.wsdl.consultar(solicitud));

      if (this.destruido) return;

      const datos = respuesta.dato as ReporteLicenciasDTIResultado | null;

      if (respuesta.code !== '200' || !datos ||
          !Array.isArray(datos.filas) ||
          !Array.isArray(datos.personas) ||
          !Array.isArray(datos.tipos) ||
          !Array.isArray(datos.estados)) {
        this.errorConsulta = respuesta.message || 'No fue posible obtener el reporte.';
        return;
      }

      this.resultado = datos;
      this.personas = datos.personas;
      this.tipos = datos.tipos;
      this.estados = datos.estados;
      this.filtro.paginaActual = datos.paginaActual;
    } catch (error: any) {
      if (this.destruido) return;

      if (error?.status === 401 || error?.status === 403) {
        this.personas = [];
        this.tipos = [];
        this.estados = [];
        this.errorConsulta = 'No tiene permiso para consultar este reporte.';
      } else {
        this.errorConsulta = error?.error?.message ||
          'No fue posible establecer comunicación con el servidor.';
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

  alternarPeriodos(idLicencia: number): void {
    this.licenciaExpandida = this.licenciaExpandida === idLicencia
      ? null : idLicencia;
  }

  nombrePersonal(personal: ReporteLicenciasPersonal): string {
    const nombre = [personal.apellidoPersonal, personal.nombrePersonal]
      .filter(Boolean).join(', ') || 'Personal N.° ' + personal.idPersonal;

    return [personal.jerarquia, personal.plaza ? 'Pza. N.° ' + personal.plaza : '', nombre]
      .filter(Boolean).join(' ');
  }

  fechaVisible(fecha: string | null): string {
    const partes = (fecha || '').substring(0, 10).split('-');
    return partes.length === 3
      ? partes[2] + '/' + partes[1] + '/' + partes[0]
      : '—';
  }

  unidadVisible(fila: ReporteLicenciaDTIFila): string {
    return [fila.unidadTiempo, fila.tipoComputo].filter(Boolean).join(' ') ||
      'Sin configuración';
  }

  claseEstado(estado: string): string {
    switch (estado) {
      case 'ACTIVA': return 'bg-success';
      case 'FINALIZADA': return 'bg-secondary';
      case 'PENDIENTE': return 'bg-warning text-dark';
      case 'ANULADA': return 'bg-danger';
      default: return 'bg-light text-dark border';
    }
  }

  claseSaldo(saldo: number): string {
    return saldo > 0 ? 'saldo-positivo' : saldo < 0 ? 'saldo-negativo' : 'saldo-agotado';
  }

  trackLicencia(index: number, fila: ReporteLicenciaDTIFila): number {
    return fila.idLicencia;
  }

  trackPeriodo(index: number, periodo: ReporteLicenciaDTIPeriodo): number {
    return periodo.idDetLicencia;
  }

  volver(): void {
    this.navbarService.setModo('personal');
    void this.router.navigate(['/pages/reportes_personal']);
  }
}
