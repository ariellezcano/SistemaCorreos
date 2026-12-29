import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from 'src/environments/environment';
import { Results } from 'src/app/modelos/results';
import {
  EstadisticasPersonalDTIFiltro,
  EstadisticasPersonalDTIResultado,
} from 'src/app/modelos/componentes/estadisticasPersonalDTI';

@Injectable({ providedIn: 'root' })
export class EstadisticasPersonalService {
  private readonly api = environment.URL + 'EstadisticasPersonal';

  constructor(private http: HttpClient) {}

  consultar(
    filtro: EstadisticasPersonalDTIFiltro
  ): Observable<Results<EstadisticasPersonalDTIResultado>> {
    let params = new HttpParams()
      .set('fechaDesde', filtro.fechaDesde)
      .set('fechaHasta', filtro.fechaHasta);

    if (filtro.idPersonal !== null) {
      params = params.set('idPersonal', String(filtro.idPersonal));
    }

    return this.http.get<Results<EstadisticasPersonalDTIResultado>>(
      this.api + '/Consultar',
      { params }
    );
  }
}
