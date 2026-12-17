import { Component, OnInit } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import Swal from 'sweetalert2';

import { CalendarioInhabil } from 'src/app/modelos/componentes/calendarioInhabil';
import { CalendarioInhabilService } from 'src/app/services/componentes/calendario-inhabil.service';

@Component({
  selector: 'app-abm-calendario-inhabil',
  templateUrl: './abm-calendario-inhabil.component.html',
  styleUrls: ['./abm-calendario-inhabil.component.scss'],
})
export class AbmCalendarioInhabilComponent implements OnInit {
  items: CalendarioInhabil[] = [];
  item: CalendarioInhabil = new CalendarioInhabil();

  tipos = ['NACIONAL', 'PROVINCIAL', 'LOCAL', 'ASUETO'];

  anio: number | null = new Date().getFullYear();
  busqueda = '';
  incluirInactivos = false;

  pagina = 1;
  cantidad = 10;
  totalRegistros = 0;
  totalPaginas = 0;

  mostrarFormulario = false;
  editando = false;
  cargando = false;
  procesando = false;

  constructor(private wsdl: CalendarioInhabilService) {}

  ngOnInit(): void {
    this.listar();
  }

  get ocupado(): boolean {
    return this.cargando || this.procesando;
  }

  get paginas(): number[] {
    const inicio = Math.max(
      1,
      Math.min(this.pagina - 2, this.totalPaginas - 4),
    );

    const fin = Math.min(this.totalPaginas, inicio + 4);

    const paginas: number[] = [];

    for (let i = inicio; i <= fin; i++) {
      paginas.push(i);
    }

    return paginas;
  }

  // ==========================================
  // LISTAR
  // ==========================================

  async listar(): Promise<void> {
    if (this.cargando) return;

    this.cargando = true;

    try {
      let result = await firstValueFrom(
        this.wsdl.getList(
          this.anio,
          this.pagina,
          this.cantidad,
          this.busqueda.trim(),
          this.incluirInactivos,
        ),
      );

      if (result.code !== '200') {
        throw new Error(
          result.message ?? 'Ocurrió un error al realizar la operación',
        );
      }

      // Controlar si quedó una página vacía
      // después de anular un registro.

      const ultimaPagina = Math.max(1, result.totalPaginas ?? 0);

      if (this.pagina > ultimaPagina) {
        this.pagina = ultimaPagina;

        result = await firstValueFrom(
          this.wsdl.getList(
            this.anio,
            this.pagina,
            this.cantidad,
            this.busqueda.trim(),
            this.incluirInactivos,
          ),
        );

        if (result.code !== '200') {
          throw new Error(
            result.message ?? 'Ocurrió un error al realizar la operación',
          );
        }
      }

      this.items = result.data ?? [];
      this.totalRegistros = result.totalRegistros ?? 0;
      this.totalPaginas = result.totalPaginas ?? 0;
    } catch (error) {
      this.items = [];
      this.totalRegistros = 0;
      this.totalPaginas = 0;

      this.mostrarError(error, 'No se pudo obtener el calendario');
    } finally {
      this.cargando = false;
    }
  }

  // ==========================================
  // BUSCAR
  // ==========================================

  buscar(): void {
    if (this.ocupado) return;

    if (
      this.anio !== null &&
      (!Number.isInteger(this.anio) || this.anio < 1900 || this.anio > 9999)
    ) {
      Swal.fire('Atención', 'Ingrese un año válido', 'warning');

      return;
    }

    this.pagina = 1;
    this.listar();
  }

  limpiarBusqueda(): void {
    if (this.ocupado) return;

    this.anio = new Date().getFullYear();
    this.busqueda = '';
    this.incluirInactivos = false;

    this.buscar();
  }

  // ==========================================
  // NUEVO DIA INHABIL
  // ==========================================

  nuevo(): void {
    if (this.ocupado) return;

    this.item = new CalendarioInhabil();
    this.editando = false;
    this.mostrarFormulario = true;
  }

  // ==========================================
  // EDITAR
  // ==========================================

  async editar(registro: CalendarioInhabil): Promise<void> {
    if (this.ocupado || !registro.activo) return;

    this.procesando = true;

    try {
      const result = await firstValueFrom(
        this.wsdl.getId(registro.idCalendarioInhabil),
      );

      if (result.code !== '200' || !result.dato) {
        throw new Error(result.message || 'No se encontró el registro');
      }

      if (!result.dato.activo) {
        throw new Error('El día inhábil ya fue anulado');
      }

      this.item = {
        ...result.dato,
        fecha: (result.dato.fecha ?? '').substring(0, 10),
      };

      this.editando = true;
      this.mostrarFormulario = true;
    } catch (error) {
      this.mostrarError(error, 'No se pudo obtener el día inhábil');
    } finally {
      this.procesando = false;
    }
  }

  // ==========================================
  // GUARDAR
  // ==========================================

  async guardar(): Promise<void> {
    if (this.ocupado) return;

    const fecha = this.item.fecha;
    const fechaUtc = new Date(fecha + 'T00:00:00Z');

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
      Number(fecha.substring(0, 4)) < 1900 ||
      Number.isNaN(fechaUtc.getTime()) ||
      fechaUtc.toISOString().substring(0, 10) !== fecha
    ) {
      Swal.fire('Atención', 'Debe ingresar una fecha válida', 'warning');

      return;
    }

    if (!this.item.descripcion.trim()) {
      Swal.fire('Atención', 'Debe ingresar una descripción', 'warning');

      return;
    }

    if (this.item.descripcion.trim().length > 200) {
      Swal.fire('Atención', 'Máximo 200 caracteres', 'warning');

      return;
    }

    if (!this.tipos.includes(this.item.tipo)) {
      Swal.fire('Atención', 'Debe seleccionar un tipo válido', 'warning');

      return;
    }

    const datos: CalendarioInhabil = {
      ...this.item,
      descripcion: this.item.descripcion.trim().toUpperCase(),
      activo: true,
    };

    this.procesando = true;

    try {
      const result = await firstValueFrom(
        this.editando
          ? this.wsdl.update(datos.idCalendarioInhabil, datos)
          : this.wsdl.insert(datos),
      );

      if (result.code !== '200' && result.code !== '201') {
        throw new Error(
          result.message ?? 'Ocurrió un error al realizar la operación',
        );
      }

      const mensaje = this.editando
        ? 'Día inhábil actualizado correctamente'
        : 'Día inhábil registrado correctamente';

      this.cancelar();

      // Mostrar el registro en el año correspondiente.

      this.anio = Number(datos.fecha.substring(0, 4));
      this.busqueda = '';
      this.pagina = 1;

      await Swal.fire({
        icon: 'success',
        title: mensaje,
        timer: 1500,
        showConfirmButton: false,
      });

      await this.listar();
    } catch (error) {
      this.mostrarError(error, 'No se pudo guardar el día inhábil');
    } finally {
      this.procesando = false;
    }
  }

  // ==========================================
  // CANCELAR FORMULARIO
  // ==========================================

  cancelar(): void {
    this.item = new CalendarioInhabil();
    this.mostrarFormulario = false;
    this.editando = false;
  }

  // ==========================================
  // ANULAR
  // ==========================================

  async anular(registro: CalendarioInhabil): Promise<void> {
    if (this.ocupado || !registro.activo) return;

    const confirmacion = await Swal.fire({
      title: '¿Anular día inhábil?',
      text: `Se anulará ${registro.descripcion} del ${this.formatearFecha(
        registro.fecha,
      )}. Dejará de computarse como feriado o asueto activo.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, anular',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc3545',
    });

    if (!confirmacion.isConfirmed || this.ocupado) return;

    this.procesando = true;

    try {
      const result = await firstValueFrom(
        this.wsdl.delete(registro.idCalendarioInhabil),
      );

      if (result.code !== '200') {
        throw new Error(
          result.message ?? 'Ocurrió un error al realizar la operación',
        );
      }

      if (this.item.idCalendarioInhabil === registro.idCalendarioInhabil) {
        this.cancelar();
      }

      await Swal.fire({
        icon: 'success',
        title: 'Día inhábil anulado correctamente',
        timer: 1500,
        showConfirmButton: false,
      });

      await this.listar();
    } catch (error) {
      this.mostrarError(error, 'No se pudo anular el día inhábil');
    } finally {
      this.procesando = false;
    }
  }

  // ==========================================
  // PAGINACION
  // ==========================================

  cambiarPagina(pagina: number): void {
    if (
      this.ocupado ||
      pagina < 1 ||
      pagina > this.totalPaginas ||
      pagina === this.pagina
    ) {
      return;
    }

    this.pagina = pagina;
    this.listar();
  }

  // ==========================================
  // FORMATEAR FECHA
  // Sin conversion de zona horaria
  // ==========================================

  formatearFecha(fecha: string): string {
    if (!fecha) return '-';

    const [anio, mes, dia] = fecha.substring(0, 10).split('-');

    return `${dia}/${mes}/${anio}`;
  }

  // ==========================================
  // COLORES POR TIPO
  // ==========================================

  claseTipo(tipo: string): string {
    switch (tipo) {
      case 'NACIONAL':
        return 'bg-primary';

      case 'PROVINCIAL':
        return 'bg-success';

      case 'LOCAL':
        return 'bg-info text-dark';

      case 'ASUETO':
        return 'bg-warning text-dark';

      default:
        return 'bg-secondary';
    }
  }

  // ==========================================
  // ERRORES DE LA API
  // ==========================================

  private mostrarError(error: any, mensaje: string): void {
    console.error(error);

    if (error?.status === 401) {
      mensaje = 'La sesión no es válida o ha expirado';
    } else if (error?.status === 403) {
      mensaje = 'No tiene permisos para realizar esta operación';
    } else if (error?.error?.message) {
      mensaje = error.error.message;
    } else if (error instanceof Error && error.message) {
      mensaje = error.message;
    }

    Swal.fire('Error', mensaje, 'error');
  }
}
