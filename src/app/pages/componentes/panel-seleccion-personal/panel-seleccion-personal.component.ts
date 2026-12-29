import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NavbarService } from 'src/app/services/navbar.service';
import { Utils } from 'src/app/utils/utils';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-panel-seleccion-personal',
  templateUrl: './panel-seleccion-personal.component.html',
  styleUrls: ['./panel-seleccion-personal.component.scss'],
})
export class PanelSeleccionPersonalComponent implements OnInit {
  rol: string = '';

  constructor(
    private router: Router,
    private navbarService: NavbarService,
  ) {}

  ngOnInit(): void {
    const personalString = Utils.getSession('personal');

    if (personalString) {
      const personal = JSON.parse(personalString);
      this.rol = personal.rol;
    }

    this.navbarService.setModo('personal');
  }

  // ==========================================
  // PERMISOS
  // ==========================================

  get puedeOperar(): boolean {
    return ['DEVELOPER', 'MANAGER', 'ADMINISTRADOR'].includes(this.rol);
  }

  get puedeAdministrarCalendario(): boolean {
    return ['DEVELOPER', 'MANAGER'].includes(this.rol);
  }

  // ==========================================
  // PERSONAL DE LA UNIDAD
  // ==========================================

  irAPersonal(): void {
    if (!this.puedeOperar) {
      return;
    }

    this.navbarService.setModo('personal');

    this.router.navigate(['/pages/lst_personal_dti']);
  }

  // ==========================================
  // LISTADO GENERAL DE LICENCIAS
  // ==========================================

  irALicencias(): void {
    if (!this.puedeOperar) {
      return;
    }

    this.navbarService.setModo('personal');

    this.router.navigate(['/pages/lst_licencias']);
  }

  // ==========================================
  // SERVICIOS DTI
  // ==========================================

  irAServicios(): void {
    if (!this.puedeOperar) {
      return;
    }
    this.moduloEnDesarrollo('Servicios DTI');
  }

  // ==========================================
  // GRUPOS DE TURNO
  // ==========================================

  // irAGruposTurno(): void {
  //   if (!this.puedeOperar) {
  //     return;
  //   }

  //   this.navbarService.setModo('personal');

  //   this.router.navigate(['/pages/abm_grupos_turno']);
  // }

  // irAGruposTurno(): void {
  //   if (!this.puedeOperar) {
  //     return;
  //   }

  //   this.moduloEnDesarrollo('Grupos de turno');
  // }

  // ==========================================
  // CALENDARIO DE DIAS INHABILES
  // ==========================================

  irACalendario(): void {
    if (!this.puedeAdministrarCalendario) {
      return;
    }

    this.navbarService.setModo('personal');

    this.router.navigate(['/pages/abm_calendario_inhabil']);
  }

  // ==========================================
  // REPORTES DE PERSONAL
  // ==========================================

  irAReportes(): void {
    if (!this.puedeOperar) {
      return;
    }

    this.navbarService.setModo('personal');

    this.router.navigate(['/pages/reportes_personal']);
  }

  // ==========================================
  // SERVICIO DTI
  // ==========================================
  // irAServiciosDTI(): void {
  //   this.router.navigate(['/pages/abm_servicios_dti']);
  // }

  irAServiciosDTI(): void {
    this.navbarService.setModo('servicios');
    this.router.navigate(['/pages/abm_servicios_dti']);
  }
  // ==========================================
  // MODULOS PENDIENTES
  // ==========================================

  private moduloEnDesarrollo(nombre: string): void {
    Swal.fire({
      title: nombre,
      text: 'Este módulo se encuentra en desarrollo.',
      icon: 'info',
      confirmButtonText: 'Aceptar',
      confirmButtonColor: '#0d6efd',
    });
  }

  // ==========================================
  // VOLVER AL PANEL PRINCIPAL
  // ==========================================

  volverAlPanel(): void {
    this.navbarService.setModo('principal');

    this.router.navigate(['/pages/principal']);
  }
}
