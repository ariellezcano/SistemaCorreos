import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Utils } from 'src/app/utils/utils';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class RegistroUsuarioService {
  other_header: any;
  api;
  busquedaPersona: any;

  constructor(private http: HttpClient) {
    this.api = environment.URLRegBus + 'usuario/';
    this.busquedaPersona = environment.URLPersona;

    //this.api = "http://10.125.31.241:3000/unidad/";
  }
  /* particularidad de la entidad */

  getLogin(usuario: string | null, password: string | null) {
    this.other_header = Utils.getHeader();
    let body = { usuario: usuario, clave: password };
    return this.http
      .post(this.api + 'find/loginSistemas', body, {
        headers: this.other_header,
      })
      .toPromise()
      .catch((err: any) => {
        return {
          code: 500,
          data: err.message,
          msg: 'Error en el servicio',
        };
      });
  }

  doFindDni(dni: any) {
    this.other_header = Utils.getHeader();
    return this.http
      .post(this.api + 'find/usuarioSistema/' + dni, {
        headers: this.other_header,
      })
      .toPromise()
      .catch((err: any) => {
        return {
          code: 500,
          data: err.message,
          msg: 'Error en el servicio',
        };
      });
  }

  BusquedaPorDni(dni: any) {
    this.other_header = Utils.getHeader();
    //URLPersona: 'http://10.125.31.23/api_sistemas/policia/getDni_policia/' + dni,
    return this.http
      .get(this.busquedaPersona + '/getDni_policia/' + dni, {
        headers: this.other_header,
      })
      .toPromise()
      .catch((err: any) => {
        return {
          code: 500,
          data: err.message,
          msg: 'Error en el servicio',
        };
      });
  }

  BusquedaPorDniContratado(dni: any) {
    this.other_header = Utils.getHeader();

    const url =
      'https://policiadigital.chaco.gob.ar:9090/api_sistemas/contratado/getDniContratado/';

    return this.http
      .get(url + encodeURIComponent(String(dni).trim()), {
        headers: this.other_header,
      })
      .toPromise()
      .catch((err: any) => {
        return {
          code: 500,
          data: err.message,
          msg: 'Error en el servicio de contratados',
        };
      });
  }

  doLoginId(cifrado: any) {
    this.other_header = Utils.getHeader();
    return this.http
      .post(this.api + 'find/idLogin/' + cifrado, {
        headers: this.other_header,
      })
      .toPromise()
      .catch((err: any) => {
        return {
          code: 500,
          data: err.message,
          msg: 'Error en el servicio',
        };
      });
  }

  patchSistemaHabilitados(id: any, nombre: any, url: any, activo: any) {
    this.other_header = Utils.getHeader();
    let body = {
      id: id,
      sistemaHabilitados: {
        nombre: nombre,
        url: url,
        activo: activo,
      },
    };
    //console.log('body e', body);
    return this.http
      .patch(this.api + 'find/sistemaHabilitados/', body, {
        headers: this.other_header,
      })
      .toPromise()
      .catch((err: any) => {
        //console.log('body', this.api);
        return {
          code: 500,
          data: err.message,
          msg: 'Error en el servicio',
        };
      });
  }
}
