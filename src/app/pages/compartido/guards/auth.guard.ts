import { Injectable } from '@angular/core';

import { CanActivate, Router, UrlTree } from '@angular/router';

import { AuthService } from 'src/app/auth/auth.service';

@Injectable({
  providedIn: 'root',
})
export class AuthGuard implements CanActivate {
  constructor(
    private router: Router,
    private authService: AuthService,
  ) {}

  // ======================================================
  // VERIFICAR ACCESO A RUTAS PROTEGIDAS
  // ======================================================

  canActivate(): boolean | UrlTree {
    if (this.authService.estaAutenticado()) {
      return true;
    }

    // Eliminar sesiones inválidas o expiradas.

    this.authService.limpiarSesion();

    // Redireccionar al login.

    return this.router.createUrlTree(['/login']);
  }
}
