import { Component, OnInit } from '@angular/core';

import { FormBuilder, Validators } from '@angular/forms';

import { Router } from '@angular/router';

import { HttpErrorResponse } from '@angular/common/http';

import { lastValueFrom } from 'rxjs';

import Swal from 'sweetalert2';

import { AuthService } from '../auth/auth.service';

import { LoginResponse } from '../auth/auth.models';

@Component({
  selector: 'app-login',

  templateUrl: './login.component.html',

  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit {
  anioActual = new Date().getFullYear();

  cargando: boolean = false;

  form = this.fb.group({
    usuario: ['', Validators.required],

    contrasenia: ['', Validators.required],
  });

  constructor(
    private fb: FormBuilder,

    private router: Router,

    private authService: AuthService,
  ) {}

  // ======================================================
  // INICIALIZACION
  // ======================================================

  ngOnInit(): void {
    if (this.authService.estaAutenticado()) {
      this.router.navigate(
        ['/pages/principal'],

        {
          replaceUrl: true,
        },
      );

      return;
    }

    // Eliminar sesiones anteriores o expiradas.

    this.authService.limpiarSesion();
  }

  // ======================================================
  // LOGIN
  // ======================================================

  async login(): Promise<void> {
    if (this.cargando) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();

      return;
    }

    const usuario = String(this.form.value.usuario ?? '').trim();

    const contrasenia = String(this.form.value.contrasenia ?? '');

    if (!usuario || !contrasenia) {
      Swal.fire({
        icon: 'warning',

        title: 'Datos incompletos',

        text: 'Ingrese su usuario y contraseña de Policía Digital.',
      });

      return;
    }

    this.cargando = true;

    try {
      const response: LoginResponse = await lastValueFrom(
        this.authService.login(
          usuario,

          contrasenia,
        ),
      );

      // AuthService ya guardó el JWT y los datos
      // de sesión correspondientes.

      const Toast = Swal.mixin({
        toast: true,

        position: 'top-end',

        showConfirmButton: false,

        timer: 3000,
      });

      Toast.fire({
        icon: 'success',

        title: 'Bienvenido Sr/a: ' + response.apellido,
      });

      // Eliminar contraseña del formulario.

      this.form.get('contrasenia')?.reset('');

      // Redireccionar al panel principal.

      await this.router.navigate(
        ['/pages/principal'],

        {
          replaceUrl: true,
        },
      );
    } catch (error) {
      this.authService.limpiarSesion();

      this.manejarError(error);
    } finally {
      this.cargando = false;
    }
  }

  // ======================================================
  // MANEJO DE ERRORES DE AUTENTICACION
  // ======================================================

  private manejarError(error: any): void {
    if (!(error instanceof HttpErrorResponse)) {
      Swal.fire({
        icon: 'error',

        title: 'Oops...',

        text: 'No fue posible iniciar sesión. ' + 'Vuelva a intentarlo.',
      });

      return;
    }

    switch (error.status) {
      // ==================================================
      // SIN CONEXION
      // ==================================================

      case 0:
        Swal.fire({
          icon: 'error',

          title: 'Error de conexión',

          text:
            'No fue posible establecer comunicación ' +
            'con el servidor del Sistema Gestión DTI.',
        });

        break;

      // ==================================================
      // SOLICITUD INCORRECTA
      // ==================================================

      case 400:
        Swal.fire({
          icon: 'warning',

          title: 'Datos incorrectos',

          text: 'Verifique los datos ingresados ' + 'y vuelva a intentarlo.',
        });

        break;

      // ==================================================
      // CREDENCIALES INCORRECTAS
      // ==================================================

      case 401:
        Swal.fire({
          icon: 'error',

          title: 'Credenciales incorrectas',

          text:
            'El usuario o la contraseña de Policía ' +
            'Digital no son válidos.',
        });

        break;

      // ==================================================
      // USUARIO NO HABILITADO
      // ==================================================

      case 403:
        Swal.fire({
          icon: 'warning',

          title: 'Usuario no habilitado',

          text:
            'No posee autorización para ingresar al ' +
            'Sistema Gestión DTI. Contáctese con ' +
            'el administrador del sistema.',
        });

        break;

      // ==================================================
      // ERROR INTERNO
      // ==================================================

      case 500:
        Swal.fire({
          icon: 'error',

          title: 'Error del servidor',

          text:
            'Ocurrió un error interno al procesar ' +
            'la autenticación. Vuelva a intentarlo.',
        });

        break;

      // ==================================================
      // ERROR DE RESPUESTA REPO
      // ==================================================

      case 502:
        Swal.fire({
          icon: 'error',

          title: 'Error de autenticación',

          text:
            'No se recibió una respuesta válida ' +
            'del servicio de Policía Digital.',
        });

        break;

      // ==================================================
      // SERVICIO NO DISPONIBLE
      // ==================================================

      case 503:
        Swal.fire({
          icon: 'warning',

          title: 'Servicio no disponible',

          text:
            'El servicio de autenticación no se ' +
            'encuentra disponible temporalmente.',
        });

        break;

      // ==================================================
      // TIEMPO DE ESPERA AGOTADO
      // ==================================================

      case 504:
        Swal.fire({
          icon: 'warning',

          title: 'Tiempo de espera agotado',

          text:
            'El servicio de Policía Digital demoró ' +
            'demasiado en responder. Intente nuevamente.',
        });

        break;

      // ==================================================
      // OTROS ERRORES
      // ==================================================

      default:
        Swal.fire({
          icon: 'error',

          title: 'Oops...',

          text: 'No fue posible iniciar sesión. ' + 'Vuelva a intentarlo.',
        });

        break;
    }
  }
}
