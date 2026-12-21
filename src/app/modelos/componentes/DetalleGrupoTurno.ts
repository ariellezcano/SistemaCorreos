export class DetalleGrupoTurno {
  idDetalleGrupoTurno: number = 0;

  grupoTurno: number = 0;
  personal: number = 0;

  fechaAlta: string | null = null;
  fechaBaja: string | null = null;

  activo: boolean = true;

  // Datos del personal

  nombrePersonal: string | null = null;
  apellidoPersonal: string | null = null;
  jerarquiaPersonal: string | null = null;
  plazaPersonal: string | null = null;

  personalActivo: boolean = true;
}