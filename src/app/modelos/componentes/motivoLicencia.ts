export class MotivoLicencia {
  idMotivoLicencia: number = 0;
  tipoLicencia: number = 0;
  descripcion: string = '';
  plazoMaximo: number | null = null;
  unidadTiempo: string | null = null;
  tipoComputo: string | null = null;
  permiteFraccionar: boolean = false;
  activo: boolean = true;

  // Datos del tipo de licencia
  descripcionTipoLicencia: string | null = null;
}
