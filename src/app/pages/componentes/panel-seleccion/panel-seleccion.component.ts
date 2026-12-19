import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NavbarService } from 'src/app/services/navbar.service';
import { Utils } from 'src/app/utils/utils';

@Component({
  selector: 'app-panel-seleccion',
  templateUrl: './panel-seleccion.component.html',
  styleUrls: ['./panel-seleccion.component.scss'],
})
export class PanelSeleccionComponent implements OnInit {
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
  }

  irAUsuarios(): void {
    this.navbarService.setModo('usuarios');
    this.router.navigate(['/pages/lst_usuario']);
  }

  IrACorreos(): void {
    this.navbarService.setModo('correos');
    this.router.navigate(['/pages/lst_usuario_solicitante']);
  }

  irASistemas(): void {
    this.navbarService.setModo('sistemas');
    this.router.navigate(['/pages/lst_sistemas']);
  }

  volverAlPanel(): void {
    this.navbarService.setModo('principal');
    this.router.navigate(['/pages/principal']);
  }

  irAConexiones(): void {
    this.navbarService.setModo('conexiones');
    this.router.navigate(['/pages/lst_conexiones']);
  }

  irAInsumos(): void {
    this.navbarService.setModo('insumos');
    this.router.navigate(['/pages/lst_equipamientos']);
  }

  irANovedades(): void {
    this.navbarService.setModo('novedades');
    this.router.navigate(['/pages/lst_novedadesDTI']);
  }

  // ======================================================
  // NUEVO PANEL DE PERSONAL DTI
  // ======================================================

  irAPersonalDTI(): void {
    this.navbarService.setModo('personal');
    this.router.navigate(['/pages/panel_personal']);
  }

  irAReportes(): void {
    this.navbarService.setModo('reportes');
    this.router.navigate(['/pages/panel_reportes']);
  }

  irARepositorioPolicial(): void {
    window.open('http://10.125.31.3:3000/user/login', '_blank');
  }
}
