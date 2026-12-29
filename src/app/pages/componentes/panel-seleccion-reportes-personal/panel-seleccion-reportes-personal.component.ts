import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NavbarService } from 'src/app/services/navbar.service';
import { Utils } from 'src/app/utils/utils';

interface TarjetaReportePersonal {
  titulo: string;
  descripcion: string;
  icono: string;
  color: string;
  ruta?: string;
}

@Component({
  selector: 'app-panel-seleccion-reportes-personal',
  templateUrl: './panel-seleccion-reportes-personal.component.html',
  styleUrls: ['./panel-seleccion-reportes-personal.component.scss'],
})
export class PanelSeleccionReportesPersonalComponent implements OnInit {
  rol = '';

  readonly reportes: TarjetaReportePersonal[] = [
    {
      titulo: 'Historial de servicios',
      descripcion:
        'Consultar asignaciones oficiales por integrante, período, tipo de servicio y franja horaria.',
      icono: 'bi bi-clipboard-data-fill',
      color: 'bg-primary',
      ruta: '/pages/reportes_personal_historial',
    },
    {
      titulo: 'Estadísticas individuales',
      descripcion:
        'Consultar la cantidad de servicios habituales, turnos, servicios especiales y reemplazos de cada integrante.',
      icono: 'bi bi-bar-chart-fill',
      color: 'bg-success',
      ruta: '/pages/reportes_personal_estadisticas',
    },
    {
      titulo: 'Balance de servicios',
      descripcion:
        'Comparar la distribución de servicios entre los integrantes de la unidad.',
      icono: 'bi bi-diagram-3-fill',
      color: 'bg-info',
      ruta: '/pages/reportes_personal_balance',
    },
    {
      titulo: 'Reporte de licencias',
      descripcion:
        'Consultar períodos, días utilizados y días disponibles de las licencias del personal.',
      icono: 'bi bi-calendar-check-fill',
      color: 'bg-warning text-dark',
      ruta: '/pages/reportes_personal_licencias',
    },
    {
      titulo: 'Disponibilidad del personal',
      descripcion:
        'Consultar personal disponible y con licencia en una fecha determinada.',
      icono: 'bi bi-people-fill',
      color: 'icon-violeta',
      ruta: '/pages/reportes_personal_disponibilidad',
    },
    {
      titulo: 'Planilla anual de licencias',
      descripcion: 'Calendario de licencias anuales y de invierno con feriados y rotación de grupos.',
      icono: 'bi bi-calendar3',
      color: 'bg-primary',
      ruta: '/pages/reportes_personal_planilla_anual',
    },
    {
      titulo: 'Informes institucionales',
      descripcion:
        'Generar reportes institucionales en formatos PDF y Excel.',
      icono: 'bi bi-file-earmark-pdf-fill',
      color: 'bg-dark',
    },
  ];

  constructor(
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
  }

  get puedeOperar(): boolean {
    return ['DEVELOPER', 'MANAGER', 'ADMINISTRADOR'].includes(this.rol);
  }

  abrirReporte(reporte: TarjetaReportePersonal): void {
    // Solamente se navega a reportes implementados y autorizados.
    if (!this.puedeOperar || !reporte.ruta) {
      return;
    }

    this.navbarService.setModo('personal');
    void this.router.navigate([reporte.ruta]);
  }

  volverAlPanel(): void {
    this.navbarService.setModo('personal');
    void this.router.navigate(['/pages/panel_personal']);
  }
}
