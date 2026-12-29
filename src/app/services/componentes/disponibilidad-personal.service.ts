import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Results } from 'src/app/modelos/results';
import {
  DisponibilidadPersonalDTIFiltro,
  DisponibilidadPersonalDTIResultado,
} from 'src/app/modelos/componentes/disponibilidadPersonalDTI';

@Injectable({ providedIn: 'root' })
export class DisponibilidadPersonalService {
  private readonly api = environment.URL + 'DisponibilidadPersonal';

  constructor(private http: HttpClient) {}

  consultar(filtro: DisponibilidadPersonalDTIFiltro):
    Observable<Results<DisponibilidadPersonalDTIResultado>> {
    const params = new HttpParams()
      .set('fecha', filtro.fecha)
      .set('horizonte', String(filtro.horizonte));

    return this.http.get<Results<DisponibilidadPersonalDTIResultado>>(
      this.api + '/Consultar', { params }
    );
  }
}
