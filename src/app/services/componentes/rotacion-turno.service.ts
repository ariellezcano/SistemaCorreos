import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

import { environment } from 'src/environments/environment';

import { Results } from 'src/app/modelos/results';

import { RotacionTurno } from 'src/app/modelos/componentes/rotacionTurno';

import { GenerarRotacionTurno } from 'src/app/modelos/componentes/generarRotacionTurno';

import { ResultadoRotacionTurno } from 'src/app/modelos/componentes/resultadoRotacionTurno';

import { GestionRotacionTurno } from 'src/app/modelos/componentes/gestionRotacionTurno';

import {
  ReprogramarRotacionTurno,
  ResultadoReprogramacionTurno,
} from 'src/app/modelos/componentes/reprogramarRotacionTurno';

import { HistorialRotacionTurno } from 'src/app/modelos/componentes/historialRotacionTurno';

@Injectable({
  providedIn: 'root',
})
export class RotacionTurnoService {
  private api = environment.URL + 'RotacionTurno';

  constructor(private http: HttpClient) {}

  // =====================================================
  // LISTAR ROTACIONES
  // =====================================================

  getList(
    fechaDesde: string,
    fechaHasta: string,
    incluirInactivos: boolean = false,
  ) {
    const params = new HttpParams()
      .set('fechaDesde', fechaDesde)
      .set('fechaHasta', fechaHasta)
      .set('incluirInactivos', incluirInactivos.toString());

    return this.http.get<Results<RotacionTurno>>(`${this.api}/Listar`, {
      params,
    });
  }

  // =====================================================
  // OBTENER ULTIMA ROTACION
  // =====================================================

  getUltima() {
    return this.http.get<Results<RotacionTurno>>(`${this.api}/Ultima`);
  }

  // =====================================================
  // PREVISUALIZAR ROTACION
  // =====================================================

  previsualizar(item: GenerarRotacionTurno) {
    return this.http.post<Results<ResultadoRotacionTurno>>(
      `${this.api}/Previsualizar`,
      item,
    );
  }

  // =====================================================
  // GENERAR ROTACION
  // =====================================================

  generar(item: GenerarRotacionTurno) {
    return this.http.post<Results<ResultadoRotacionTurno>>(
      `${this.api}/Generar`,
      item,
    );
  }

  // =====================================================
  // PREVISUALIZAR ADELANTAMIENTO
  // =====================================================

  previsualizarReprogramacion(item: ReprogramarRotacionTurno) {
    return this.http.post<Results<ResultadoReprogramacionTurno>>(
      `${this.api}/PrevisualizarReprogramacion`,
      item,
    );
  }

  // =====================================================
  // CONFIRMAR ADELANTAMIENTO
  // =====================================================

  reprogramar(item: ReprogramarRotacionTurno) {
    return this.http.post<Results<ResultadoReprogramacionTurno>>(
      `${this.api}/Reprogramar`,
      item,
    );
  }

  // =====================================================
  // ANULAR ROTACION
  // =====================================================

  anular(idRotacionTurno: number, item: GestionRotacionTurno) {
    return this.http.put<Results<RotacionTurno>>(
      `${this.api}/Anular/${idRotacionTurno}`,
      item,
    );
  }

  // =====================================================
  // RESTABLECER ROTACION
  // =====================================================

  restablecer(idRotacionTurno: number, item: GestionRotacionTurno) {
    return this.http.put<Results<RotacionTurno>>(
      `${this.api}/Restablecer/${idRotacionTurno}`,
      item,
    );
  }

  // =====================================================
  // CAMBIAR GRUPO DESIGNADO
  // Conservado por compatibilidad.
  // El backend impide romper la secuencia.
  // =====================================================

  cambiarGrupo(idRotacionTurno: number, item: GestionRotacionTurno) {
    return this.http.put<Results<RotacionTurno>>(
      `${this.api}/CambiarGrupo/${idRotacionTurno}`,
      item,
    );
  }

  // =====================================================
  // CONSULTAR HISTORIAL
  // =====================================================

  getHistorial(idRotacionTurno: number) {
    return this.http.get<Results<HistorialRotacionTurno>>(
      `${this.api}/Historial/${idRotacionTurno}`,
    );
  }
}
