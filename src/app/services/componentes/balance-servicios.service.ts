import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from 'src/environments/environment';
import { Results } from 'src/app/modelos/results';
import {
  BalanceServiciosDTIFiltro,
  BalanceServiciosDTIResultado,
} from 'src/app/modelos/componentes/balanceServiciosDTI';

@Injectable({ providedIn: 'root' })
export class BalanceServiciosService {
  private readonly api = environment.URL + 'BalanceServicios';

  constructor(private http: HttpClient) {}

  consultar(filtro: BalanceServiciosDTIFiltro):
    Observable<Results<BalanceServiciosDTIResultado>> {
    const params = new HttpParams()
      .set('fechaDesde', filtro.fechaDesde)
      .set('fechaHasta', filtro.fechaHasta);

    return this.http.get<Results<BalanceServiciosDTIResultado>>(
      this.api + '/Consultar', { params }
    );
  }
}
