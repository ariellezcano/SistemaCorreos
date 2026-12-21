import { DetalleGrupoTurno } from './DetalleGrupoTurno';

export class GrupoTurno {
  idGrupoTurno: number = 0;

  nombre: string = '';
  descripcion: string | null = null;

  orden: number = 1;

  fechaAlta: string | null = null;
  fechaBaja: string | null = null;

  activo: boolean = true;

  totalIntegrantes: number = 0;

  integrantes: DetalleGrupoTurno[] = [];
}
