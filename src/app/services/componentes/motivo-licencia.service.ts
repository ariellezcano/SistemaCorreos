import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';

import { MotivoLicencia } from 'src/app/modelos/componentes/motivoLicencia';
import { Results } from 'src/app/modelos/results';

import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class MotivoLicenciaService {
  api: string;

  constructor(private http: HttpClient) {
    this.api = environment.URL + 'MotivoLicencia';
  }

  // ==========================================
  // LISTAR TODOS LOS MOTIVOS ACTIVOS
  // ==========================================

  getList() {
    return this.http.get<Results<MotivoLicencia>>(this.api);
  }

  // ==========================================
  // LISTAR MOTIVOS POR TIPO DE LICENCIA
  // ==========================================

  getListPorTipo(idTipoLicencia: number) {
    return this.http.get<Results<MotivoLicencia>>(
      `${this.api}/Listar/${idTipoLicencia}`,
    );
  }

  // ==========================================
  // OBTENER MOTIVO DE LICENCIA POR ID
  // ==========================================

  getId(idMotivoLicencia: number) {
    return this.http.get<Results<MotivoLicencia>>(
      `${this.api}/${idMotivoLicencia}`,
    );
  }
}
