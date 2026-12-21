import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';

import { GrupoTurno } from 'src/app/modelos/componentes/grupoTurno';
import { DetalleGrupoTurno } from 'src/app/modelos/componentes/DetalleGrupoTurno';
import { Results } from 'src/app/modelos/results';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class GrupoTurnoService {
  api: string;

  constructor(private http: HttpClient) {
    this.api = environment.URL + 'GrupoTurno';
  }

  // =====================================================
  // LISTAR GRUPOS
  // =====================================================

  getList(incluirInactivos: boolean = false) {
    return this.http.get<Results<GrupoTurno>>(
      `${this.api}/Listar`,
      {
        params: {
          incluirInactivos: incluirInactivos.toString(),
        },
      }
    );
  }

  // =====================================================
  // OBTENER GRUPO
  // =====================================================

  getId(id: number) {
    return this.http.get<Results<GrupoTurno>>(
      `${this.api}/${id}`
    );
  }

  // =====================================================
  // CREAR GRUPO
  // =====================================================

  insert(item: GrupoTurno) {
    const datos = {
      nombre: item.nombre,
      descripcion: item.descripcion,
      orden: item.orden,
    };

    return this.http.post<Results<GrupoTurno>>(
      this.api,
      datos
    );
  }

  // =====================================================
  // ACTUALIZAR GRUPO
  // =====================================================

  update(id: number, item: GrupoTurno) {
    const datos = {
      idGrupoTurno: id,
      nombre: item.nombre,
      descripcion: item.descripcion,
      orden: item.orden,
    };

    return this.http.put<Results<GrupoTurno>>(
      `${this.api}/${id}`,
      datos
    );
  }

  // =====================================================
  // DESACTIVAR GRUPO
  // =====================================================

  delete(id: number) {
    return this.http.delete<Results<GrupoTurno>>(
      `${this.api}/${id}`
    );
  }

  // =====================================================
  // LISTAR INTEGRANTES
  // =====================================================

  getIntegrantes(
    idGrupoTurno: number,
    incluirInactivos: boolean = false
  ) {
    return this.http.get<Results<DetalleGrupoTurno>>(
      `${this.api}/Integrantes/${idGrupoTurno}`,
      {
        params: {
          incluirInactivos: incluirInactivos.toString(),
        },
      }
    );
  }

  // =====================================================
  // PERSONAL SIN GRUPO
  // =====================================================

  getPersonalDisponible(filtro: string = '') {
    return this.http.get<Results<DetalleGrupoTurno>>(
      `${this.api}/PersonalDisponible`,
      {
        params: {
          filtro: filtro.trim(),
        },
      }
    );
  }

  // =====================================================
  // AGREGAR INTEGRANTE
  // =====================================================

  insertIntegrante(item: DetalleGrupoTurno) {
    const datos = {
      grupoTurno: item.grupoTurno,
      personal: item.personal,
    };

    return this.http.post<Results<DetalleGrupoTurno>>(
      `${this.api}/Integrantes`,
      datos
    );
  }

  // =====================================================
  // TRASLADAR INTEGRANTE
  // =====================================================

  updateIntegrante(
    id: number,
    item: DetalleGrupoTurno
  ) {
    const datos = {
      idDetalleGrupoTurno: id,
      grupoTurno: item.grupoTurno,
      personal: item.personal,
    };

    return this.http.put<Results<DetalleGrupoTurno>>(
      `${this.api}/Integrantes/${id}`,
      datos
    );
  }

  // =====================================================
  // QUITAR INTEGRANTE
  // =====================================================

  deleteIntegrante(id: number) {
    return this.http.delete<Results<DetalleGrupoTurno>>(
      `${this.api}/Integrantes/${id}`
    );
  }
}