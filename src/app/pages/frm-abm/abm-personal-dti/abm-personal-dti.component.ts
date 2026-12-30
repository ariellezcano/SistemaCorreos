import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PersonalDTI } from 'src/app/modelos/componentes/personalDTI';
import { PersonalDTIService } from 'src/app/services/componentes/personal-dti.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-abm-personal-dti',
  templateUrl: './abm-personal-dti.component.html',
  styleUrls: ['./abm-personal-dti.component.scss'],
})
export class AbmPersonalDtiComponent implements OnInit {

  // ID recibido por parámetro
  id: number = 0;

  // Indica si estamos creando o modificando
  editando: boolean = false;

  // Indica si el personal es contratado
  esContratado: boolean = false;

  // Indica si se realizó una búsqueda exitosa
  personalEncontrado: boolean = false;

  // Estados del formulario
  cargando: boolean = false;
  guardando: boolean = false;

  // Modelo
  item: PersonalDTI = new PersonalDTI();

  constructor(
    private route: Router,
    private url: ActivatedRoute,
    private wsdl: PersonalDTIService,
  ) {}

  /* =====================================================
     INICIALIZACIÓN
  ===================================================== */

  ngOnInit(): void {

    this.id = Number(this.url.snapshot.params['id']) || 0;

    this.editando = this.id > 0;

    if (this.editando) {
      this.buscarPorId();
    }
  }

  /* =====================================================
     BUSCAR POR ID
  ===================================================== */

  async buscarPorId(): Promise<void> {

    this.cargando = true;

    try {

      const data: any = await firstValueFrom(
        this.wsdl.getId(this.id)
      );

      const result = JSON.parse(JSON.stringify(data));

      if (String(result.code) === '200' && result.dato) {

        this.item = result.dato;

        /*
         * Identificamos automáticamente si se trata
         * de personal contratado.
         */

        this.esContratado =
          String(this.item.jerarquia || '')
            .trim()
            .toUpperCase() === 'CONTRATADO';

        this.personalEncontrado = true;

        // Normalizamos las fechas para los input date
        this.normalizarFechas();

      } else {

        Swal.fire(
          'Atención',
          result.message || 'No se encontró el personal.',
          'warning'
        );
      }

    } catch (error) {

      console.error('Error buscarPorId():', error);

      Swal.fire({
        title: 'Error',
        text: 'No fue posible obtener los datos del personal.',
        icon: 'error',
      });

    } finally {

      this.cargando = false;
    }
  }

  /* =====================================================
     PERSONAL SELECCIONADO DESDE EL NUEVO BUSCADOR
  ===================================================== */

  doFound(data: any): void {

    if (
      String(data?.code) !== '200' ||
      !data?.data
    ) {
      return;
    }

    // Identificamos el tipo de personal
    this.esContratado =
      data.tipoPersonal === 'CONTRATADO';

    // Inicializamos un nuevo modelo
    this.item = new PersonalDTI();

    // Datos comunes
    this.item.apellido = data.data.apellido;
    this.item.nombre = data.data.nombre;
    this.item.dni = Number(data.data.DNI);

    /*
     * PERSONAL CONTRATADO
     */

    if (this.esContratado) {

      this.item.jerarquia = 'CONTRATADO';

      this.item.plaza = '';

      this.item.nroCred = '';

      this.item.domicilio =
        data.data.domicilio || '';

      this.limpiarCamposPoliciales();

    } else {

      /*
       * PERSONAL POLICIAL
       */

      this.item.jerarquia =
        data.data.jerarquia || '';

      this.item.plaza =
        String(data.data.plaza ?? '');

    }

    // Todo nuevo personal se registra activo
    this.item.activo = true;

    this.item.fechaBaja = null;

    // Habilitamos el formulario
    this.personalEncontrado = true;
  }

  /* =====================================================
     LIMPIAR PERSONAL SELECCIONADO
  ===================================================== */

  limpiarPersonal(): void {

    /*
     * Este método se ejecuta cuando:
     *
     * - Se cambia el tipo de personal.
     * - Se modifica el DNI.
     * - Se realiza una nueva búsqueda.
     */

    if (this.editando || this.guardando) {
      return;
    }

    this.item = new PersonalDTI();

    this.esContratado = false;

    this.personalEncontrado = false;
  }

  /* =====================================================
     LIMPIAR CAMPOS EXCLUSIVOS DEL PERSONAL POLICIAL
  ===================================================== */

  private limpiarCamposPoliciales(): void {

    if (!this.esContratado) {
      return;
    }

    this.item.jerarquia = 'CONTRATADO';

    this.item.plaza = '';

    this.item.nroCred = '';

    this.item.fechaIngresoPol = null as any;

    this.item.armamento = null as any;

    this.item.calibre = null as any;

    this.item.nroSerie = null as any;
  }

  /* =====================================================
     VALIDAR DATOS
  ===================================================== */

  private validarDatos(): boolean {

    if (!this.personalEncontrado) {

      Swal.fire({
        title: 'Atención',
        text: 'Primero debe buscar y seleccionar el personal.',
        icon: 'warning',
      });

      return false;
    }

    if (
      !this.item.nombre ||
      !String(this.item.nombre).trim() ||
      !this.item.apellido ||
      !String(this.item.apellido).trim() ||
      !this.item.dni
    ) {

      Swal.fire({
        title: 'Atención',
        text: 'Los datos personales están incompletos.',
        icon: 'warning',
      });

      return false;
    }

    /*
     * Validaciones exclusivas del personal policial.
     */

    if (!this.esContratado) {

      if (
        !this.item.jerarquia ||
        !String(this.item.jerarquia).trim()
      ) {

        Swal.fire({
          title: 'Atención',
          text: 'Debe indicar la jerarquía del personal.',
          icon: 'warning',
        });

        return false;
      }

      if (
        !this.item.plaza ||
        !String(this.item.plaza).trim()
      ) {

        Swal.fire({
          title: 'Atención',
          text: 'El personal policial no posee una plaza válida.',
          icon: 'warning',
        });

        return false;
      }
    }

    /*
     * Validamos las longitudes de acuerdo
     * con la tabla PERSONALDTI.
     */

    const campos: {
      nombre: string;
      valor: any;
      maximo: number;
    }[] = [

      {
        nombre: 'Nombre',
        valor: this.item.nombre,
        maximo: 50
      },
      {
        nombre: 'Apellido',
        valor: this.item.apellido,
        maximo: 30
      },
      {
        nombre: 'Nro. Credencial',
        valor: this.item.nroCred,
        maximo: 10
      },
      {
        nombre: 'Jerarquía',
        valor: this.item.jerarquia,
        maximo: 30
      },
      {
        nombre: 'Plaza',
        valor: this.item.plaza,
        maximo: 10
      },
      {
        nombre: 'Legajo',
        valor: this.item.legajo,
        maximo: 10
      },
      {
        nombre: 'Armamento',
        valor: this.item.armamento,
        maximo: 20
      },
      {
        nombre: 'Calibre',
        valor: this.item.calibre,
        maximo: 4
      },
      {
        nombre: 'Nro. Serie',
        valor: this.item.nroSerie,
        maximo: 10
      },
      {
        nombre: 'Instrumento Legal',
        valor: this.item.instrumentoLegal,
        maximo: 25
      },
      {
        nombre: 'Domicilio',
        valor: this.item.domicilio,
        maximo: 50
      },
      {
        nombre: 'Teléfono Celular',
        valor: this.item.telefonoCel,
        maximo: 10
      }

    ];

    for (const campo of campos) {

      if (
        campo.valor != null &&
        String(campo.valor).length > campo.maximo
      ) {

        Swal.fire({
          title: 'Atención',
          text:
            `El campo ${campo.nombre} no puede superar ` +
            `los ${campo.maximo} caracteres.`,
          icon: 'warning',
        });

        return false;
      }
    }

    return true;
  }

  /* =====================================================
     PREPARAR DATOS PARA GUARDAR
  ===================================================== */

  private prepararDatos(): void {

    this.item.nombre =
      String(this.item.nombre || '').trim();

    this.item.apellido =
      String(this.item.apellido || '').trim();

    this.item.dni = Number(this.item.dni);

    this.item.jerarquia =
      String(this.item.jerarquia || '').trim();

    this.item.plaza =
      String(this.item.plaza ?? '').trim();

    this.item.nroCred =
      String(this.item.nroCred ?? '').trim();

    /*
     * Los input date pueden devolver una cadena vacía.
     * Convertimos esas cadenas en NULL para .NET.
     */

    this.item.fechaNacimiento =
      (this.item.fechaNacimiento || null) as any;

    this.item.fechaAltaUnidad =
      (this.item.fechaAltaUnidad || null) as any;

    this.item.fechaIngresoPol =
      (this.item.fechaIngresoPol || null) as any;

    /*
     * Garantizamos que los campos policiales
     * no se guarden para personal contratado.
     */

    if (this.esContratado) {

      this.limpiarCamposPoliciales();
    }
  }

  /* =====================================================
     GUARDAR
  ===================================================== */

  async guardar(): Promise<void> {

    if (this.guardando || this.cargando) {
      return;
    }

    this.prepararDatos();

    if (!this.validarDatos()) {
      return;
    }

    this.guardando = true;

    try {

      if (this.editando) {

        await this.actualizar();

      } else {

        await this.crear();
      }

    } catch (error) {

      console.error('Error guardar():', error);

      Swal.fire({
        title: 'Error al guardar',
        text: 'Verifique los datos e intente nuevamente.',
        icon: 'error',
      });

    } finally {

      this.guardando = false;
    }
  }

  /* =====================================================
     CREAR
  ===================================================== */

  private async crear(): Promise<void> {

    /*
     * Todo Personal DTI nuevo se registra ACTIVO.
     * fechaBaja permanece NULL.
     */

    this.item.activo = true;

    this.item.fechaBaja = null;

    const data: any = await firstValueFrom(
      this.wsdl.insert(this.item)
    );

    const result = JSON.parse(JSON.stringify(data));

    if (
      String(result.code) === '201' ||
      String(result.code) === '200'
    ) {

      await Swal.fire({
        position: 'top-end',
        icon: 'success',
        title: 'Personal registrado correctamente',
        showConfirmButton: false,
        timer: 1500,
      });

      this.back();

    } else {

      Swal.fire(
        'Atención',
        result.message ||
        result.msg ||
        'No fue posible registrar el personal.',
        'warning'
      );
    }
  }

  /* =====================================================
     ACTUALIZAR
  ===================================================== */

  private async actualizar(): Promise<void> {

    const data: any = await firstValueFrom(

      this.wsdl.update(
        this.item.idPersonal,
        this.item
      )

    );

    const result = JSON.parse(JSON.stringify(data));

    if (String(result.code) === '200') {

      await Swal.fire({
        position: 'top-end',
        icon: 'success',
        title: 'Personal actualizado correctamente',
        showConfirmButton: false,
        timer: 1500,
      });

      this.back();

    } else {

      Swal.fire(
        'Atención',
        result.message ||
        result.msg ||
        'No fue posible actualizar el personal.',
        'warning'
      );
    }
  }

  /* =====================================================
     NORMALIZAR FECHAS
  ===================================================== */

  private normalizarFechas(): void {

    this.item.fechaNacimiento = this.fechaInput(
      this.item.fechaNacimiento
    ) as any;

    this.item.fechaAltaUnidad = this.fechaInput(
      this.item.fechaAltaUnidad
    ) as any;

    this.item.fechaIngresoPol = this.fechaInput(
      this.item.fechaIngresoPol
    ) as any;
  }

  /* =====================================================
     FORMATEAR FECHA PARA INPUT DATE
  ===================================================== */

  private fechaInput(fecha: any): string | null {

    if (!fecha) {
      return null;
    }

    return String(fecha).substring(0, 10);
  }

  /* =====================================================
     VOLVER
  ===================================================== */

  back(): void {

    this.route.navigate([
      'pages/lst_personal_dti'
    ]);
  }
}