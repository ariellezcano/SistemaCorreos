import { Component, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import Swal from 'sweetalert2';

import { Utils } from 'src/app/utils/utils';

import { FilPersonalDtiComponent } from '../../filtros/fil-personal-dti/fil-personal-dti.component';

import { PersonalDTI } from 'src/app/modelos/componentes/personalDTI';
import { PersonalDTIService } from 'src/app/services/componentes/personal-dti.service';

@Component({
  selector: 'app-lst-personal-dti',
  templateUrl: './lst-personal-dti.component.html',
  styleUrls: ['./lst-personal-dti.component.scss'],
})
export class LstPersonalDtiComponent implements OnInit {
  @ViewChild(FilPersonalDtiComponent, { static: false })
  fil!: FilPersonalDtiComponent;

  items: PersonalDTI[] = [];

  rol: string = '';

  constructor(
    private wsdl: PersonalDTIService,
    private route: Router,
  ) {}

  // ==========================================
  // INICIALIZACION
  // ==========================================

  ngOnInit(): void {
    const personal = Utils.getSession('personal');

    if (personal) {
      try {
        const obj = JSON.parse(personal);

        this.rol = obj.rol || '';
      } catch {
        this.rol = '';
      }
    }
  }

  // ==========================================
  // RECIBIR LISTADO
  // ==========================================

  doFound(event: PersonalDTI[]): void {
    // Conservar el orden global aplicado por SQL antes de la paginación.
    this.items = event;
  }

  // ==========================================
  // VISUALIZAR PLAZA
  // ==========================================

  private jerarquiaNormalizada(jerarquia: string | null | undefined): string {
    return String(jerarquia ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[.°ºª]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  plazaVisible(item: PersonalDTI): string {
    const jerarquia = this.jerarquiaNormalizada(item.jerarquia);

    // Jefes, oficiales y contratados: la columna queda vacía.
    if (
      !/^(?:(?:SUBOFICIAL|SARGENTO|CABO)(?:\s|$)|(?:AGENTE|PERSONAL DE TROPA)$)/.test(
        jerarquia
      )
    ) {
      return '';
    }

    // Mostrar solo plazas numéricas válidas y mayores a cero.
    // La columna ya se llama Plaza: no hace falta repetir el prefijo.
    const plaza = String(item.plaza ?? '')
      .trim()
      .toUpperCase()
      .replace(/^(?:PLAZA|PZA)\.?\s*/, '')
      .replace(/^N[.°ºª]*\s*/, '')
      .trim();

    const digitos = /^[0-9]{1,3}(?:\.[0-9]{3})+$/.test(plaza)
      ? plaza.replace(/\./g, '')
      : plaza;

    if (!/^[0-9]+$/.test(digitos)) {
      return '';
    }

    const numero = Number(digitos);

    return Number.isInteger(numero) && numero > 0 && numero <= 2147483647
      ? plaza
      : '';
  }

  // ==========================================
  // AGREGAR / EDITAR
  // ==========================================

  linkear(id: number = 0): void {
    this.route.navigateByUrl('pages/abm_personal_dti/' + id);
  }

  // ==========================================
  // VOLVER
  // ==========================================

  back(): void {
    this.route.navigate(['pages/lst_personal_dti']);
  }

  // ==========================================
  // CONFIRMAR ELIMINACION
  // ==========================================

  async eliminar(id: number): Promise<void> {
    const confirmacion = await Swal.fire({
      title: '¿Está seguro de eliminar?',

      text: 'Esta acción eliminará el registro seleccionado.',

      icon: 'warning',

      showCancelButton: true,

      confirmButtonText: 'Eliminar',

      cancelButtonText: 'Cancelar',

      confirmButtonColor: '#dc3545',

      cancelButtonColor: '#6c757d',
    });

    if (!confirmacion.isConfirmed) {
      return;
    }

    await this.eliminacion(id);
  }

  // ==========================================
  // ELIMINACION
  // ==========================================

  async eliminacion(id: number): Promise<void> {
    try {
      const data = await firstValueFrom(this.wsdl.delete(id));

      const result: any = data;

      if (result.code === '200') {
        await Swal.fire(
          'Operación realizada',
          result.message || 'Registro eliminado correctamente.',
          'success',
        );

        this.fil.filter();
      } else {
        Swal.fire('Atención', result.message, 'warning');
      }
    } catch (error: any) {
      console.error(error);

      Swal.fire({
        title: 'Error al eliminar el registro',

        text: error?.error?.message || 'Verifique e intente nuevamente.',

        icon: 'error',
      });
    }
  }

  // ==========================================
  // PERMISOS
  // ==========================================

  puedeOperar(): boolean {
    return (
      this.rol === 'MANAGER' ||
      this.rol === 'DEVELOPER' ||
      this.rol === 'ADMINISTRADOR'
    );
  }

  puedeEliminar(): boolean {
    return this.rol === 'MANAGER' || this.rol === 'DEVELOPER';
  }
}
