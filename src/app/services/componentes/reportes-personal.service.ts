import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from 'src/environments/environment';
import { Results } from 'src/app/modelos/results';
import {
  ConsultaServiciosDTIFiltro,
  ConsultaServiciosDTIResultado,
} from 'src/app/modelos/componentes/consultaServiciosDTI';

@Injectable({
  providedIn: 'root',
})
export class ReportesPersonalService {
  private readonly api = environment.URL + 'ReportePersonal';

  constructor(private http: HttpClient) {}

  consultarServicios(
    filtro: ConsultaServiciosDTIFiltro
  ): Observable<Results<ConsultaServiciosDTIResultado>> {
    let params = new HttpParams()
      .set('fechaDesde', filtro.fechaDesde)
      .set('fechaHasta', filtro.fechaHasta)
      .set('paginaActual', String(filtro.paginaActual))
      .set('tamanoPagina', String(filtro.tamanoPagina));

    if (filtro.idPersonal !== null) {
      params = params.set('idPersonal', String(filtro.idPersonal));
    }

    if (filtro.tipoServicio) {
      params = params.set('tipoServicio', filtro.tipoServicio);
    }

    if (filtro.turno) {
      params = params.set('turno', filtro.turno);
    }

    return this.http.get<Results<ConsultaServiciosDTIResultado>>(
      this.api + '/ConsultaServicios',
      { params }
    );
  }
}
