import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Licencias } from 'src/app/modelos/componentes/licencias';
import { Results } from 'src/app/modelos/results';
import { environment } from 'src/environments/environment';

export interface FiltrosLicencias {
  filtro?: string;
  anio?: number | null;
  idTipoLicencia?: number | null;
  idMotivoLicencia?: number | null;
  idPersonal?: number | null;
  estado?: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class LicenciasService {

  api: string;

  constructor(private http: HttpClient) {
    this.api = environment.URL + 'Licencias';
  }

  // ==========================================
  // LISTADO GENERAL DE LICENCIAS
  // ==========================================

  getListGeneral(
    pagina: number,
    cantidad: number,
    filtros: FiltrosLicencias = {}
  ) {
    let params = new HttpParams()
      .set('pagina', pagina.toString())
      .set('tamanoPagina', cantidad.toString());

    if (filtros.filtro?.trim()) {
      params = params.set(
        'filtro',
        filtros.filtro.trim()
      );
    }

    if (filtros.anio != null) {
      params = params.set(
        'anio',
        filtros.anio.toString()
      );
    }

    if (filtros.idTipoLicencia != null) {
      params = params.set(
        'idTipoLicencia',
        filtros.idTipoLicencia.toString()
      );
    }

    if (filtros.idMotivoLicencia != null) {
      params = params.set(
        'idMotivoLicencia',
        filtros.idMotivoLicencia.toString()
      );
    }

    if (filtros.idPersonal != null) {
      params = params.set(
        'idPersonal',
        filtros.idPersonal.toString()
      );
    }

    if (filtros.estado?.trim()) {
      params = params.set(
        'estado',
        filtros.estado.trim()
      );
    }

    return this.http.get<Results<Licencias>>(
      `${this.api}/ListarGeneral`,
      { params }
    );
  }

  // ==========================================
  // LISTAR LICENCIAS POR PERSONAL
  // ==========================================

  getList(
    idPersonal: number,
    pagina: number,
    cantidad: number,
    busqueda?: string
  ) {
    const params = {
      pagina: pagina.toString(),
      tamanoPagina: cantidad.toString(),
      filtro: busqueda ?? '',
    };

    return this.http.get<Results<Licencias>>(
      `${this.api}/Listar/${idPersonal}`,
      { params }
    );
  }

  // ==========================================
  // OBTENER POR ID
  // ==========================================

  getId(idLicencia: number) {
    return this.http.get<Results<Licencias>>(
      `${this.api}/${idLicencia}`
    );
  }

  // ==========================================
  // CREAR
  // ==========================================

  insert(licencia: Licencias) {
    return this.http.post<Results<Licencias>>(
      this.api,
      licencia
    );
  }

  // ==========================================
  // EDITAR
  // ==========================================

  update(idLicencia: number, licencia: Licencias) {
    return this.http.put<Results<Licencias>>(
      `${this.api}/${idLicencia}`,
      licencia
    );
  }

  // ==========================================
  // ANULAR
  // ==========================================

  delete(idLicencia: number) {
    return this.http.delete<Results<Licencias>>(
      `${this.api}/${idLicencia}`
    );
  }
}