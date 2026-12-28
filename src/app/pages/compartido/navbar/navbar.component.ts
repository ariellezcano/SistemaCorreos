import {
  Component,
  Input,
  OnInit,
  OnChanges,
  OnDestroy,
} from '@angular/core';

import { NavigationEnd, PRIMARY_OUTLET, Router } from '@angular/router';

import { Subscription } from 'rxjs';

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
export class NavbarComponent implements OnInit, OnChanges, OnDestroy {
  usuario = '';

  @Input() modo!: string;

  config: NavbarConfig = NAVBAR_CONFIG['principal'];

  private navegacion?: Subscription;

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

    this.usuario = `${personal.apellido || ''} ${personal.nombre || ''}`.trim();

    this.actualizarConfiguracion(this.router.url);

    // Actualizar también al navegar mediante routerLink, al usar
    // los botones del navegador o al terminar una redirección.
    this.navegacion = this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.actualizarConfiguracion(event.urlAfterRedirects);
      }
    });
  }

  ngOnChanges(): void {
    // Un cambio del modo recibido no debe ocultar los enlaces
    // de servicios si la ruta actual pertenece a ese módulo.
    this.actualizarConfiguracion(this.router.url);
  }

  ngOnDestroy(): void {
    this.navegacion?.unsubscribe();
  }

  // ======================================================
  // CONFIGURACION DEL NAVBAR SEGUN LA RUTA ACTUAL
  // ======================================================

  private obtenerRuta(url: string): string {
    const arbol = this.router.parseUrl(url);
    const segmentos: string[] = [];

    let grupo = arbol.root.children[PRIMARY_OUTLET];

    while (grupo) {
      segmentos.push(...grupo.segments.map(segmento => segmento.path));
      grupo = grupo.children[PRIMARY_OUTLET];
    }

    return '/' + segmentos.join('/');
  }

  private actualizarConfiguracion(url: string): void {
    const ruta = this.obtenerRuta(url);

    const rutaPanelPersonal = '/pages/panel_personal';

    // En el panel general de personal conservar el menú personal.
    if (ruta === rutaPanelPersonal) {
      this.config = NAVBAR_CONFIG['personal'];
      return;
    }

    // Utilizar las rutas ya definidas en navbar.config.ts.
    // No duplicar la lista de formularios en este componente.
    const configServicios = NAVBAR_CONFIG['servicios'];

    const perteneceAServicios = configServicios.links.some(link =>
      link.route !== rutaPanelPersonal &&
      (ruta === link.route || ruta.startsWith(link.route + '/'))
    );

    if (perteneceAServicios) {
      this.config = configServicios;
      return;
    }

    // Mantener los modos existentes para el resto del sistema.
    const modoActual = this.modo || this.navbarService.getModo();

    this.config = NAVBAR_CONFIG[modoActual] || NAVBAR_CONFIG['principal'];
  }

  // ======================================================
  // CONFIRMAR CIERRE DE SESION
  // ======================================================

  logout(): void {
    Swal.fire({
      title: '¿Estás seguro?',
      text: '¡Deberá volver a iniciar sesión!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: '¡Sí!',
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
    Utils.clearSession();

    this.navbarService.setModo('principal');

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
