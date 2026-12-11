import { Component, Input, OnInit } from '@angular/core';

import { Router } from '@angular/router';

import { Utils } from 'src/app/utils/utils';

import Swal from 'sweetalert2';

import { NAVBAR_CONFIG, NavbarConfig } from './navbar.config';

import { NavbarService } from 'src/app/services/navbar.service';

import { AuthService } from 'src/app/auth/auth.service';

@Component({
  selector: 'app-navbar',

  templateUrl: './navbar.component.html',

  styleUrls: ['./navbar.component.scss'],
})
export class NavbarComponent implements OnInit {
  usuario!: {};

  @Input() modo!: string;

  config!: NavbarConfig;

  constructor(
    private router: Router,

    private navbarService: NavbarService,

    private authService: AuthService,
  ) {}

  // ======================================================
  // INICIALIZACION
  // ======================================================

  ngOnInit(): void {
    const personal = JSON.parse(Utils.getSession('personal') || '{}');

    this.usuario = `${personal.apellido || ''} ${personal.nombre || ''}`;
  }

  // ======================================================
  // CONFIGURACION DEL NAVBAR
  // ======================================================

  ngOnChanges(): void {
    this.config = NAVBAR_CONFIG[this.modo];
  }

  // ======================================================
  // CONFIRMAR CIERRE DE SESION
  // ======================================================

  logout(): void {
    Swal.fire({
      title: 'Estás seguro?',

      text: 'Deberá volver a iniciar sesión!',

      icon: 'warning',

      showCancelButton: true,

      confirmButtonColor: '#3085d6',

      cancelButtonColor: '#d33',

      confirmButtonText: 'Si!',
    }).then((result) => {
      if (result.isConfirmed) {
        this.cerrar();
      }
    });
  }

  // ======================================================
  // CERRAR SESION
  // ======================================================

  cerrar(): void {
    // Conservar la limpieza de sesión original.

    Utils.clearSession();

    // Restablecer el modo del navbar.

    this.navbarService.setModo('principal');

    // Cerrar sesión JWT y redireccionar al login.

    this.authService.logout();
  }

  // ======================================================
  // VOLVER AL PANEL PRINCIPAL
  // ======================================================

  volverAlPanel(): void {
    this.navbarService.setModo('principal');

    this.router.navigate(['/pages/principal']);
  }
}
