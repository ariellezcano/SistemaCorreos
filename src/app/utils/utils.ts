import { HttpHeaders } from '@angular/common/http';
import Swal, { SweetAlertIcon } from 'sweetalert2';

export class Utils {
  public static US = '';

  public static TK = '';

  // ======================================================
  // GUARDAR SESION
  // ======================================================

  public static setSession(key: string, data: string): void {
    sessionStorage.setItem('estaLogueado', '1');

    sessionStorage.setItem(key, data);
  }

  // ======================================================
  // OBTENER SESION
  // ======================================================

  public static getSession(key: any): string | null {
    return sessionStorage.getItem(key);
  }

  // ======================================================
  // OBTENER TOKEN JWT
  // ======================================================

  public static getToken(): string | null {
    return sessionStorage.getItem('loginAuth');
  }

  // ======================================================
  // GUARDAR TOKEN JWT
  // ======================================================

  public static setToken(token: any): void {
    if (typeof token === 'string' && token.trim()) {
      sessionStorage.setItem('loginAuth', token);
    } else {
      sessionStorage.removeItem('loginAuth');
    }

    // Eliminar tokens de la implementación anterior.

    localStorage.removeItem('loginAuth');
  }

  // ======================================================
  // LIMPIAR SESION
  // ======================================================

  public static clearSession(): void {
    sessionStorage.clear();

    localStorage.removeItem('loginAuth');
  }

  // ======================================================
  // HEADER ORIGINAL PARA SERVICIOS EXTERNOS
  // ======================================================

  public static getHeader(): HttpHeaders {
    let uid;

    try {
      uid = JSON.parse('' + localStorage.getItem(this.US)).token;
    } catch (error) {
      uid = '';
    }

    if (uid == undefined) {
      uid = '';
    }

    const header = new HttpHeaders({
      uid: uid,

      Authorization: '' + localStorage.getItem(this.TK),
    });

    return header;
  }

  // ======================================================
  // MOSTRAR NOTIFICACIONES
  // ======================================================

  public static showToas(msg: string, type: SweetAlertIcon): void {
    const Toast = Swal.mixin({
      toast: true,

      position: 'top-end',

      showConfirmButton: false,

      timer: 3000,

      timerProgressBar: true,

      didOpen: (toast) => {
        toast.addEventListener('mouseenter', Swal.stopTimer);

        toast.addEventListener('mouseleave', Swal.resumeTimer);
      },
    });

    Toast.fire({
      icon: type,

      title: msg,
    });
  }

  // ======================================================
  // DEVOLUCION TIPO ENTREGA
  // ======================================================

  static devolucionTE(valor: string): string {
    let d = '';

    switch (valor) {
      case 'PP':
        d = 'PRESTAMO PROVISORIO';

        break;

      case 'PC':
        d = 'PROVISION CON CARGO';

        break;

      case 'SE':
        d = 'ORDEN DE SERVICIO EXTERNO';

        break;

      case 'RE':
        d = 'ENTREGA POR RELEVAMIENTO';

        break;
    }

    return d;
  }

  // ======================================================
  // EXPORTAR TABLA A EXCEL
  // ======================================================

  static exportTableToExcel(tableID: any, filename = '') {
    return new Promise((resolve) => {
      var downloadLink;

      var dataType = 'application/vnd.ms-excel';

      var navigator: any;

      var tableSelect: any = document.getElementById(tableID);

      var tableHTML = tableSelect.outerHTML.replace(/ /g, '%20');

      filename = filename ? filename + '.xlsx' : 'excel_data.xlsx';

      downloadLink = document.createElement('a');

      document.body.appendChild(downloadLink);

      downloadLink.href = 'data:' + dataType + ', ' + tableHTML;

      downloadLink.download = filename;

      downloadLink.click();

      resolve(true);
    });
  }

  // ======================================================
  // DELAY
  // ======================================================

  static delay(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // ======================================================
  // DECODIFICAR TOKEN JWT
  // ======================================================

  private static decodificarToken(token: string): any | null {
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

      const bytes = Uint8Array.from(
        contenido,

        (caracter) => caracter.charCodeAt(0),
      );

      const json = new TextDecoder('utf-8').decode(bytes);

      const payload = JSON.parse(json);

      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        return null;
      }

      return payload;
    } catch {
      return null;
    }
  }

  // ======================================================
  // VERIFICAR EXPIRACION DEL TOKEN
  // ======================================================

  public static tokenExpirado(): boolean {
    const token = this.getToken();

    if (!token) {
      return true;
    }

    const payload = this.decodificarToken(token);

    if (
      !payload ||
      typeof payload.exp !== 'number' ||
      !Number.isFinite(payload.exp)
    ) {
      return true;
    }

    return Date.now() >= payload.exp * 1000;
  }

  // ======================================================
  // VERIFICAR AUTENTICACION
  // ======================================================

  public static autenticacion(): boolean {
    try {
      const token = this.getToken();

      if (!token) {
        return false;
      }

      return !this.tokenExpirado();
    } catch (error) {
      return false;
    }
  }
}
