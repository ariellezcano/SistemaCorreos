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
  IniciarRectificacionServicio,
  GuardarRectificacionServicio,
  PlanillaServicio,
  CopiarSemanaServicio,
  ResultadoCopiaSemanaServicio,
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
    const params = new HttpParams()
      .set('fechaDesde', fechaDesde);

    return this.http.get<Results<ServicioSemana>>(
      `${this.api}/Previsualizar`,
      { params }
    );
  }

  // ======================================================
  // RECUPERAR PLANILLA GUARDADA
  // ======================================================

  obtenerPlanilla(
    fechaDesde: string
  ): Observable<Results<PlanillaServicioDetalle>> {
    const params = new HttpParams()
      .set('fechaDesde', fechaDesde);

    return this.http.get<Results<PlanillaServicioDetalle>>(
      `${this.api}/Planilla`,
      { params }
    );
  }

  // ======================================================
  // GUARDAR O ACTUALIZAR BORRADOR
  // ======================================================

  guardarBorrador(
    item: GuardarBorradorServicio
  ): Observable<Results<PlanillaServicioDetalle>> {
    return this.http.post<Results<PlanillaServicioDetalle>>(
      `${this.api}/GuardarBorrador`,
      item
    );
  }

  // ======================================================
  // VALIDAR ANTES DE CONFIRMAR
  // ======================================================

  previsualizarConfirmacion(
    item: PrevisualizarConfirmacionServicio
  ): Observable<Results<ResultadoConfirmacionServicio>> {
    return this.http.post<Results<ResultadoConfirmacionServicio>>(
      `${this.api}/PrevisualizarConfirmacion`,
      item
    );
  }

  // ======================================================
  // CONFIRMAR PLANILLA PERSISTIDA
  // ======================================================

  confirmar(
    item: ConfirmarPlanillaServicio
  ): Observable<Results<PlanillaServicioDetalle>> {
    return this.http.post<Results<PlanillaServicioDetalle>>(
      `${this.api}/Confirmar`,
      item
    );
  }

  // ======================================================
  // ADMINISTRACION DE RECTIFICACIONES
  // ======================================================

  iniciarRectificacion(
    item: IniciarRectificacionServicio
  ): Observable<Results<PlanillaServicioDetalle>> {
    return this.http.post<Results<PlanillaServicioDetalle>>(
      `${this.api}/IniciarRectificacion`, item
    );
  }

  obtenerRectificacion(
    fechaDesde: string
  ): Observable<Results<PlanillaServicioDetalle>> {
    const params = new HttpParams().set('fechaDesde', fechaDesde);
    return this.http.get<Results<PlanillaServicioDetalle>>(
      `${this.api}/Rectificacion`, { params }
    );
  }

  guardarRectificacion(
    item: GuardarRectificacionServicio
  ): Observable<Results<PlanillaServicioDetalle>> {
    return this.http.post<Results<PlanillaServicioDetalle>>(
      `${this.api}/GuardarRectificacion`, item
    );
  }

  cancelarRectificacion(
    item: PrevisualizarConfirmacionServicio
  ): Observable<Results<PlanillaServicioDetalle>> {
    return this.http.post<Results<PlanillaServicioDetalle>>(
      `${this.api}/CancelarRectificacion`, item
    );
  }

  // ======================================================
  // COPIAR SEMANA ANTERIOR (PREVISUALIZACION)
  // ======================================================

  previsualizarCopiaSemana(
    item: CopiarSemanaServicio
  ): Observable<Results<ResultadoCopiaSemanaServicio>> {
    return this.http.post<Results<ResultadoCopiaSemanaServicio>>(
      `${this.api}/PrevisualizarCopiaSemana`, item
    );
  }

  // ======================================================
  // DESCARGAR PLANILLA GUARDADA EN PDF O PNG
  // ======================================================

  exportarPlanilla(
    idPlanillaServicio: number,
    controlVersion: string,
    formato: 'pdf' | 'png'
  ): Observable<Blob> {
    const params = new HttpParams().set('controlVersion', controlVersion);

    return this.http.get(
      `${this.api}/Exportar/${idPlanillaServicio}/${formato}`,
      { params, responseType: 'blob' }
    );
  }

  exportarDiasPlanilla(
    idPlanillaServicio: number,
    controlVersion: string,
    fechas: string[]
  ): Observable<Blob> {
    let params = new HttpParams().set('controlVersion', controlVersion);

    // HttpParams es inmutable; enviar un parámetro por fecha.
    for (const fecha of fechas) {
      params = params.append('fechas', fecha);
    }

    return this.http.get(
      `${this.api}/ExportarDias/${idPlanillaServicio}/png`,
      { params, responseType: 'blob' }
    );
  }

  listarVersiones(fechaDesde: string): Observable<Results<PlanillaServicio>> {
    const params = new HttpParams().set('fechaDesde', fechaDesde);
    return this.http.get<Results<PlanillaServicio>>(
      `${this.api}/Versiones`, { params }
    );
  }

  obtenerVersion(idPlanillaServicio: number): Observable<Results<PlanillaServicioDetalle>> {
    return this.http.get<Results<PlanillaServicioDetalle>>(
      `${this.api}/Version/${idPlanillaServicio}`
    );
  }
}
