import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';

import { Results } from 'src/app/modelos/results';
import { ConfigHorarioServicio } from 'src/app/modelos/componentes/configHorarioServicio';
import { FeriadoServicio } from 'src/app/modelos/componentes/feriadoServicio';

import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ConfiguracionServicioService {

  api: string;

  constructor(private http: HttpClient) {

    this.api = environment.URL + 'ConfiguracionServicio';
  }

  // =====================================================
  // HORARIOS
  // =====================================================

  getHorarios() {

    return this.http.get<Results<ConfigHorarioServicio>>(
      `${this.api}/Horarios`
    );
  }

  updateHorario(item: ConfigHorarioServicio) {

    return this.http.put<Results<ConfigHorarioServicio>>(
      `${this.api}/Horarios/${item.idConfigHorarioServicio}`,
      item
    );
  }

  // =====================================================
  // FERIADOS
  // =====================================================

  getFeriados(anio: number) {

    return this.http.get<Results<FeriadoServicio>>(
      `${this.api}/Feriados`,
      {
        params: {
          anio: anio.toString(),
        },
      }
    );
  }

  updateFeriado(id: number, generaTurno: boolean) {

    return this.http.put<Results<FeriadoServicio>>(
      `${this.api}/Feriados/${id}`,
      {
        idCalendarioInhabil: id,
        generaTurno,
      }
    );
  }
}