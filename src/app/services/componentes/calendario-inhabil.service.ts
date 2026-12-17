import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';

import { CalendarioInhabil } from 'src/app/modelos/componentes/calendarioInhabil';
import { Results } from 'src/app/modelos/results';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class CalendarioInhabilService {
  api: string;

  constructor(private http: HttpClient) {
    this.api = environment.URL + 'CalendarioInhabil';
  }

  // ==========================================
  // LISTAR
  // ==========================================

  getList(
    anio: number | null,
    pagina: number = 1,
    cantidad: number = 10,
    filtro: string = '',
    incluirInactivos: boolean = false,
  ) {
    let params = new HttpParams()
      .set('pagina', pagina.toString())
      .set('tamanoPagina', cantidad.toString())
      .set('filtro', filtro)
      .set('incluirInactivos', incluirInactivos.toString());

    if (anio !== null) {
      params = params.set('anio', anio.toString());
    }

    return this.http.get<Results<CalendarioInhabil>>(
      `${this.api}/Listar`,
      { params },
    );
  }

  // ==========================================
  // OBTENER POR ID
  // ==========================================

  getId(id: number) {
    return this.http.get<Results<CalendarioInhabil>>(
      `${this.api}/${id}`,
    );
  }

  // ==========================================
  // CREAR
  // ==========================================

  insert(item: CalendarioInhabil) {
    return this.http.post<Results<CalendarioInhabil>>(
      this.api,
      item,
    );
  }

  // ==========================================
  // EDITAR
  // ==========================================

  update(id: number, item: CalendarioInhabil) {
    return this.http.put<Results<CalendarioInhabil>>(
      `${this.api}/${id}`,
      item,
    );
  }

  // ==========================================
  // ANULAR
  // ==========================================

  delete(id: number) {
    return this.http.delete<Results<CalendarioInhabil>>(
      `${this.api}/${id}`,
    );
  }
}