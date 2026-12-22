export class HistorialRotacionTurno {
  idHistorialRotacionTurno: number = 0;

  rotacionTurno: number = 0;

  accion: string = '';

  // GRUPO ANTERIOR Y NUEVO

  grupoAnterior: number | null = null;

  grupoNuevo: number | null = null;

  // ESTADO ANTERIOR Y NUEVO

  anuladaAnterior: boolean = false;

  anuladaNueva: boolean = false;

  // CONSUMO DE ROTACIÓN

  consumeRotacionAnterior: boolean = true;

  consumeRotacionNueva: boolean = true;

  // DATOS DE AUDITORÍA

  motivo: string = '';

  fechaRegistro: string = '';

  usuario: number = 0;

  // DATOS COMPLEMENTARIOS

  nombreGrupoAnterior?: string | null = null;

  nombreGrupoNuevo?: string | null = null;

  nombreUsuario?: string | null = null;

  apellidoUsuario?: string | null = null;
}
