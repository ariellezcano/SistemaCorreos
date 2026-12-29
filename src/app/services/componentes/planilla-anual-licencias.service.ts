import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Results } from 'src/app/modelos/results';
import { PlanillaAnualLicenciasDTI } from 'src/app/modelos/componentes/planillaAnualLicenciasDTI';

@Injectable({ providedIn: 'root' })
export class PlanillaAnualLicenciasService {
  private readonly api = environment.URL + 'PlanillaAnualLicencias';
  constructor(private http: HttpClient) {}

  consultar(anio: number): Observable<Results<PlanillaAnualLicenciasDTI>> {
    const params = new HttpParams().set('anio', String(anio));
    return this.http.get<Results<PlanillaAnualLicenciasDTI>>(
      this.api + '/Consultar', { params });
  }
}
