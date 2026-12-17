export class Licencias {
  idLicencia: number = 0;
  nroExpte: string | null = null;
  anio: number = 0;
  totalDias: number = 0;
  tipoLicencia: string | null = null;
  estado: string | null = null;
  personal: number | null = null;
  activo: boolean = true;

  // Control de días
  diasUtilizados: number = 0;
  diasDisponibles: number = 0;
  avisoViaje: boolean = false;

  // Días de viaje disponibles
  diasViajeDisponibles: number = 0;

  // Datos del personal
  nombrePersonal: string | null = null;
  apellidoPersonal: string | null = null;
  dniPersonal: number | null = null;

  // Relación con MOTIVOLICENCIA
  motivoLicencia: number | null = null;

  // Datos del tipo de licencia
  idTipoLicencia: number | null = null;
  descripcionTipoLicencia: string | null = null;

  // Datos del motivo de licencia
  descripcionMotivoLicencia: string | null = null;
  plazoMaximo: number | null = null;
  unidadTiempo: string | null = null;
  tipoComputo: string | null = null;
  permiteFraccionar: boolean | null = null;
}
