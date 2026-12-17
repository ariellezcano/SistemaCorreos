import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';

import { TipoLicencia } from 'src/app/modelos/componentes/tipoLicencia';
import { Results } from 'src/app/modelos/results';

import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class TipoLicenciaService {
  api: string;

  constructor(private http: HttpClient) {
    this.api = environment.URL + 'TipoLicencia';
  }

  // ==========================================
  // LISTAR TIPOS DE LICENCIAS ACTIVOS
  // ==========================================

  getList() {
    return this.http.get<Results<TipoLicencia>>(this.api);
  }

  // ==========================================
  // OBTENER TIPO DE LICENCIA POR ID
  // ==========================================

  getId(idTipoLicencia: number) {
    return this.http.get<Results<TipoLicencia>>(
      `${this.api}/${idTipoLicencia}`,
    );
  }
}
