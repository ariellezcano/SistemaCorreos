import { HttpClient } from '@angular/common/http';

import { Injectable } from '@angular/core';

import { environment } from 'src/environments/environment';

import { Results } from 'src/app/modelos/results';

import { RotacionTurno } from 'src/app/modelos/componentes/rotacionTurno';

import { GenerarRotacionTurno } from 'src/app/modelos/componentes/generarRotacionTurno';

import { ResultadoRotacionTurno } from 'src/app/modelos/componentes/resultadoRotacionTurno';

@Injectable({
  providedIn: 'root',
})
export class RotacionTurnoService {
  api: string;

  constructor(private http: HttpClient) {
    this.api = environment.URL + 'RotacionTurno';
  }

  // ======================================================
  // LISTAR ROTACIONES
  // ======================================================

  getList(
    fechaDesde: string,
    fechaHasta: string,
    incluirInactivos: boolean = false,
  ) {
    const params = {
      fechaDesde,
      fechaHasta,
      incluirInactivos: incluirInactivos.toString(),
    };

    return this.http.get<Results<RotacionTurno>>(`${this.api}/Listar`, {
      params,
    });
  }

  // ======================================================
  // OBTENER ULTIMA ROTACION
  // ======================================================

  getUltima() {
    return this.http.get<Results<RotacionTurno>>(`${this.api}/Ultima`);
  }

  // ======================================================
  // PREVISUALIZAR ROTACION
  // ======================================================

  previsualizar(item: GenerarRotacionTurno) {
    return this.http.post<Results<ResultadoRotacionTurno>>(
      `${this.api}/Previsualizar`,
      item,
    );
  }

  // ======================================================
  // GENERAR ROTACION
  // ======================================================

  generar(item: GenerarRotacionTurno) {
    return this.http.post<Results<ResultadoRotacionTurno>>(
      `${this.api}/Generar`,
      item,
    );
  }
}
