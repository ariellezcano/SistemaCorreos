import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from 'src/environments/environment';
import { Results } from 'src/app/modelos/results';
import {
  ReporteLicenciasDTIFiltro,
  ReporteLicenciasDTIResultado,
} from 'src/app/modelos/componentes/reporteLicenciasDTI';

@Injectable({
  providedIn: 'root',
})
export class ReporteLicenciasService {
  private readonly api = environment.URL + 'ReporteLicencias';

  constructor(private http: HttpClient) {}

  consultar(
    filtro: ReporteLicenciasDTIFiltro
  ): Observable<Results<ReporteLicenciasDTIResultado>> {
    let params = new HttpParams()
      .set('anio', String(filtro.anio))
      .set('paginaActual', String(filtro.paginaActual))
      .set('tamanoPagina', String(filtro.tamanoPagina));

    if (filtro.idPersonal !== null) {
      params = params.set('idPersonal', String(filtro.idPersonal));
    }
    if (filtro.tipoLicencia) {
      params = params.set('tipoLicencia', filtro.tipoLicencia);
    }
    if (filtro.estado) {
      params = params.set('estado', filtro.estado);
    }
    if (filtro.saldo) {
      params = params.set('saldo', filtro.saldo);
    }

    return this.http.get<Results<ReporteLicenciasDTIResultado>>(
      this.api + '/Consultar',
      { params }
    );
  }
}
