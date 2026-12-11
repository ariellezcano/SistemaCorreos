import { Injectable } from '@angular/core';

import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse,
} from '@angular/common/http';

import { Observable, throwError } from 'rxjs';

import { catchError } from 'rxjs/operators';

import Swal from 'sweetalert2';

import { AuthService } from './auth.service';

import { environment } from '../../environments/environment';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private procesandoCierreSesion = false;

  constructor(private authService: AuthService) {}

  // ======================================================
  // INTERCEPTAR SOLICITUDES HTTP
  // ======================================================

  intercept(
    request: HttpRequest<any>,
    next: HttpHandler,
  ): Observable<HttpEvent<any>> {
    // No modificar solicitudes a servicios externos.

    if (!this.esApiPropia(request.url)) {
      return next.handle(request);
    }

    // El login no necesita token JWT.

    if (this.esEndpointLogin(request.url)) {
      return next.handle(request);
    }

    const token = this.authService.getToken();

    // Verificar existencia y vigencia del token.

    if (!token || this.authService.tokenExpirado()) {
      this.cerrarSesionPorExpiracion();

      return throwError(
        () =>
          new HttpErrorResponse({
            status: 401,

            statusText: 'Unauthorized',

            url: request.url,

            error: {
              code: 401,

              msg: 'La sesión no es válida o ha expirado.',
            },
          }),
      );
    }

    // Agregar JWT a la solicitud.

    const requestAutenticada = request.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });

    // Ejecutar solicitud y controlar errores.

    return next.handle(requestAutenticada).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401 && this.authService.getToken() === token) {
          this.cerrarSesionPorExpiracion();
        }

        return throwError(() => error);
      }),
    );
  }

  // ======================================================
  // VERIFICAR QUE LA URL SEA DE NUESTRA API
  // ======================================================

  private esApiPropia(url: string): boolean {
    try {
      const apiUrl = new URL(environment.URL, window.location.origin);

      const requestUrl = new URL(url, window.location.origin);

      const apiPath = apiUrl.pathname.replace(/\/+$/, '') + '/';

      const requestPath = requestUrl.pathname;

      return (
        requestUrl.origin === apiUrl.origin && requestPath.startsWith(apiPath)
      );
    } catch {
      return false;
    }
  }

  // ======================================================
  // IDENTIFICAR ENDPOINT LOGIN
  // ======================================================

  private esEndpointLogin(url: string): boolean {
    try {
      const loginUrl = new URL(
        environment.URL + 'Auth/Login',
        window.location.origin,
      );

      const requestUrl = new URL(url, window.location.origin);

      const loginPath = loginUrl.pathname.replace(/\/+$/, '').toLowerCase();

      const requestPath = requestUrl.pathname.replace(/\/+$/, '').toLowerCase();

      return requestUrl.origin === loginUrl.origin && requestPath === loginPath;
    } catch {
      return false;
    }
  }

  // ======================================================
  // CERRAR SESION POR TOKEN INVALIDO O EXPIRADO
  // ======================================================

  private cerrarSesionPorExpiracion(): void {
    if (this.procesandoCierreSesion) {
      return;
    }

    this.procesandoCierreSesion = true;

    this.authService.logout();

    Swal.fire({
      icon: 'warning',

      title: 'Sesión finalizada',

      text:
        'Su sesión ha expirado o ya no es válida. ' +
        'Por favor, vuelva a iniciar sesión.',

      confirmButtonText: 'Aceptar',

      allowOutsideClick: false,
    }).finally(() => {
      this.procesandoCierreSesion = false;
    });
  }
}
