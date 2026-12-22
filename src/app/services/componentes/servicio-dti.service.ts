import { HttpClient } from '@angular/common/http';

import { Injectable } from '@angular/core';

import { environment } from 'src/environments/environment';

import { Results } from 'src/app/modelos/results';

import { ServicioSemana } from 'src/app/modelos/componentes/servicioSemana';

@Injectable({
  providedIn: 'root',
})
export class ServicioDTIService {
  api: string;

  constructor(private http: HttpClient) {
    this.api = environment.URL + 'ServicioDTI';
  }

  // ======================================================
  // PREVISUALIZAR SEMANA
  // ======================================================

  previsualizar(fechaDesde: string) {
    const params = {
      fechaDesde,
    };

    return this.http.get<Results<ServicioSemana>>(`${this.api}/Previsualizar`, {
      params,
    });
  }
}
