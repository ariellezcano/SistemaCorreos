import { Injectable } from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { Router } from '@angular/router';

import { Observable, BehaviorSubject } from 'rxjs';

import { tap } from 'rxjs/operators';

import { environment } from '../../environments/environment';

import {
  LoginRequest,
  LoginResponse,
  UsuarioAutenticado,
  JwtPayload,
} from './auth.models';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly api = environment.URL + 'Auth';

  private readonly TOKEN_KEY = 'loginAuth';

  private readonly PERSONAL_KEY = 'personal';

  private readonly USER_KEY = 'user';

  private readonly AUTH_KEY = 'estaLogueado';

  private readonly USUARIO_AUTH_KEY = 'usuarioAuth';

  private readonly EXPIRACION_KEY = 'tokenExpiracion';

  private sesionActivaSubject = new BehaviorSubject<boolean>(
    this.estaAutenticado(),
  );

  public sesionActiva$ = this.sesionActivaSubject.asObservable();

  constructor(
    private http: HttpClient,
    private router: Router,
  ) {}

  // ======================================================
  // LOGIN
  // ======================================================

  login(usuario: string, contrasenia: string): Observable<LoginResponse> {
    const request: LoginRequest = {
      usuario: usuario,

      contrasenia: contrasenia,
    };

    return this.http.post<LoginResponse>(`${this.api}/Login`, request).pipe(
      tap((response: LoginResponse) => {
        this.guardarSesion(response);
      }),
    );
  }

  // ======================================================
  // GUARDAR SESION
  // ======================================================

  private guardarSesion(response: LoginResponse): void {
    if (!response || !response.token) {
      throw new Error('El servidor no devolvió un token válido.');
    }

    const payload = this.decodificarToken(response.token);

    if (
      !payload ||
      typeof payload.exp !== 'number' ||
      !Number.isFinite(payload.exp) ||
      payload.exp * 1000 <= Date.now()
    ) {
      throw new Error('El token recibido no tiene una vigencia válida.');
    }

    this.limpiarSesion();

    // TOKEN JWT

    sessionStorage.setItem(this.TOKEN_KEY, response.token);

    // COMPATIBILIDAD CON EL SISTEMA ACTUAL

    const personal = {
      apellido: response.apellido,

      nombre: response.nombre,

      rol: response.rol,
    };

    sessionStorage.setItem(this.PERSONAL_KEY, JSON.stringify(personal));

    sessionStorage.setItem(this.USER_KEY, JSON.stringify(response.idUsuario));

    // DATOS COMPLETOS DEL USUARIO AUTENTICADO

    const usuario: UsuarioAutenticado = {
      idUsuario: response.idUsuario,

      usuarioRepo: response.usuarioRepo,

      nombre: response.nombre,

      apellido: response.apellido,

      idRol: response.idRol,

      rol: response.rol,
    };

    sessionStorage.setItem(this.USUARIO_AUTH_KEY, JSON.stringify(usuario));

    sessionStorage.setItem(this.EXPIRACION_KEY, response.expiracion);

    sessionStorage.setItem(this.AUTH_KEY, '1');

    this.sesionActivaSubject.next(true);
  }

  // ======================================================
  // OBTENER TOKEN
  // ======================================================

  getToken(): string | null {
    return sessionStorage.getItem(this.TOKEN_KEY);
  }

  // ======================================================
  // DECODIFICAR JWT
  // ======================================================

  private decodificarToken(token: string): JwtPayload | null {
    try {
      const partes = token.split('.');

      if (partes.length !== 3) {
        return null;
      }

      let base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');

      while (base64.length % 4 !== 0) {
        base64 += '=';
      }

      const contenido = window.atob(base64);

      const bytes = Uint8Array.from(contenido, (caracter) =>
        caracter.charCodeAt(0),
      );

      const json = new TextDecoder('utf-8').decode(bytes);

      const payload = JSON.parse(json);

      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        return null;
      }

      return payload as JwtPayload;
    } catch {
      return null;
    }
  }

  // ======================================================
  // OBTENER PAYLOAD
  // ======================================================

  getPayload(): JwtPayload | null {
    const token = this.getToken();

    if (!token) {
      return null;
    }

    return this.decodificarToken(token);
  }

  // ======================================================
  // VALIDAR EXPIRACION
  // ======================================================

  tokenExpirado(): boolean {
    const payload = this.getPayload();

    if (
      !payload ||
      typeof payload.exp !== 'number' ||
      !Number.isFinite(payload.exp)
    ) {
      return true;
    }

    const fechaExpiracion = payload.exp * 1000;

    return Date.now() >= fechaExpiracion;
  }

  // ======================================================
  // VERIFICAR SESION
  // ======================================================

  estaAutenticado(): boolean {
    const token = this.getToken();

    if (!token) {
      return false;
    }

    return !this.tokenExpirado();
  }

  // ======================================================
  // OBTENER USUARIO AUTENTICADO
  // ======================================================

  getUsuario(): UsuarioAutenticado | null {
    if (!this.estaAutenticado()) {
      return null;
    }

    try {
      const usuario = sessionStorage.getItem(this.USUARIO_AUTH_KEY);

      if (!usuario) {
        return null;
      }

      return JSON.parse(usuario) as UsuarioAutenticado;
    } catch {
      return null;
    }
  }

  // ======================================================
  // OBTENER ID USUARIO
  // ======================================================

  getIdUsuario(): number {
    return this.getUsuario()?.idUsuario ?? 0;
  }

  // ======================================================
  // OBTENER ROL
  // ======================================================

  getRol(): string {
    return this.getUsuario()?.rol ?? '';
  }

  // ======================================================
  // VERIFICAR ROL
  // ======================================================

  tieneRol(...roles: string[]): boolean {
    if (!this.estaAutenticado()) {
      return false;
    }

    const rolActual = this.getRol().trim().toUpperCase();

    return roles.some((rol) => rol.trim().toUpperCase() === rolActual);
  }

  // ======================================================
  // TIEMPO RESTANTE DEL TOKEN
  // ======================================================

  getTiempoRestante(): number {
    const payload = this.getPayload();

    if (
      !payload ||
      typeof payload.exp !== 'number' ||
      !Number.isFinite(payload.exp)
    ) {
      return 0;
    }

    const diferencia = payload.exp * 1000 - Date.now();

    return Math.max(0, Math.floor(diferencia / 1000));
  }

  // ======================================================
  // LIMPIAR SESION
  // ======================================================

  limpiarSesion(): void {
    sessionStorage.removeItem(this.TOKEN_KEY);

    sessionStorage.removeItem(this.PERSONAL_KEY);

    sessionStorage.removeItem(this.USER_KEY);

    sessionStorage.removeItem(this.AUTH_KEY);

    sessionStorage.removeItem(this.USUARIO_AUTH_KEY);

    sessionStorage.removeItem(this.EXPIRACION_KEY);

    sessionStorage.removeItem('navbarModo');

    // Eliminar posibles tokens anteriores.

    localStorage.removeItem(this.TOKEN_KEY);

    this.sesionActivaSubject.next(false);
  }

  // ======================================================
  // CERRAR SESION
  // ======================================================

  logout(): void {
    this.limpiarSesion();

    this.router.navigate(['/login'], {
      replaceUrl: true,
    });
  }
}
