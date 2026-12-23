import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from 'src/environments/environment';

import { Results } from 'src/app/modelos/results';
import { ServicioSemana } from 'src/app/modelos/componentes/servicioSemana';

import {
  GuardarBorradorServicio,
  PlanillaServicioDetalle,
  PrevisualizarConfirmacionServicio,
  ConfirmarPlanillaServicio,
  ResultadoConfirmacionServicio,
} from 'src/app/modelos/componentes/planillaServicio';

@Injectable({
  providedIn: 'root',
})
export class ServicioDTIService {
  private api = environment.URL + 'ServicioDTI';

  constructor(private http: HttpClient) {}

  // ======================================================
  // PREVISUALIZAR SEMANA
  // ======================================================

  previsualizar(fechaDesde: string): Observable<Results<ServicioSemana>> {
    const params = new HttpParams().set('fechaDesde', fechaDesde);

    return this.http.get<Results<ServicioSemana>>(`${this.api}/Previsualizar`, {
      params,
    });
  }

  // ======================================================
  // RECUPERAR PLANILLA GUARDADA
  // ======================================================

  obtenerPlanilla(
    fechaDesde: string,
  ): Observable<Results<PlanillaServicioDetalle>> {
    const params = new HttpParams().set('fechaDesde', fechaDesde);

    return this.http.get<Results<PlanillaServicioDetalle>>(
      `${this.api}/Planilla`,
      { params },
    );
  }

  // ======================================================
  // GUARDAR O ACTUALIZAR BORRADOR
  // ======================================================

  guardarBorrador(
    item: GuardarBorradorServicio,
  ): Observable<Results<PlanillaServicioDetalle>> {
    return this.http.post<Results<PlanillaServicioDetalle>>(
      `${this.api}/GuardarBorrador`,
      item,
    );
  }

  // ======================================================
  // VALIDAR ANTES DE CONFIRMAR
  // ======================================================

  previsualizarConfirmacion(
    item: PrevisualizarConfirmacionServicio,
  ): Observable<Results<ResultadoConfirmacionServicio>> {
    return this.http.post<Results<ResultadoConfirmacionServicio>>(
      `${this.api}/PrevisualizarConfirmacion`,
      item,
    );
  }

  // ======================================================
  // CONFIRMAR PLANILLA PERSISTIDA
  // ======================================================

  confirmar(
    item: ConfirmarPlanillaServicio,
  ): Observable<Results<PlanillaServicioDetalle>> {
    return this.http.post<Results<PlanillaServicioDetalle>>(
      `${this.api}/Confirmar`,
      item,
    );
  }
}
