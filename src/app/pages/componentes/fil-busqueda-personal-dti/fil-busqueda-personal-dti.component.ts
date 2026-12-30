import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { RegistroUsuarioService } from 'src/app/services/index.service';
import Swal from 'sweetalert2';

export type TipoPersonalDTI = 'POLICIAL' | 'CONTRATADO';

@Component({
  selector: 'app-fil-busqueda-personal-dti',
  templateUrl: './fil-busqueda-personal-dti.component.html',
  styleUrls: ['./fil-busqueda-personal-dti.component.scss']
})
export class FilBusquedaPersonalDtiComponent implements OnInit {

  @Output()
  filter: EventEmitter<any> = new EventEmitter<any>();

  @Output()
  limpiar: EventEmitter<void> = new EventEmitter<void>();

  tipoPersonal: TipoPersonalDTI = 'POLICIAL';

  search: string = '';

  cargando: boolean = false;

  constructor(
    private wsdl: RegistroUsuarioService
  ) {}

  ngOnInit(): void {}

  /* =====================================================
     SELECCIONAR TIPO DE PERSONAL
  ===================================================== */

  seleccionarTipo(tipo: TipoPersonalDTI): void {

    if (this.cargando || this.tipoPersonal === tipo) {
      return;
    }

    this.tipoPersonal = tipo;

    this.search = '';

    this.limpiar.emit();
  }

  /* =====================================================
     CAMBIO DE DNI
  ===================================================== */

  cambiarDni(dni: string): void {

    this.search = dni;

    this.limpiar.emit();
  }

  /* =====================================================
     BUSCAR PERSONAL
  ===================================================== */

  async buscar(): Promise<void> {

    if (this.cargando) {
      return;
    }

    const dni = String(this.search || '').trim();

    if (!/^\d{7,8}$/.test(dni)) {

      Swal.fire({
        title: 'Atención',
        text: 'Ingrese un número de DNI válido.',
        icon: 'warning'
      });

      return;
    }

    this.limpiar.emit();

    try {

      this.cargando = true;

      let respuesta: any;

      /* =============================================
         PERSONAL POLICIAL
      ============================================= */

      if (this.tipoPersonal === 'POLICIAL') {

        respuesta = await this.wsdl.BusquedaPorDni(dni);

      } else {

        /* ===========================================
           PERSONAL CONTRATADO
        =========================================== */

        respuesta = await this.wsdl.BusquedaPorDniContratado(dni);
      }

      /* =============================================
         VALIDAR RESPUESTA
      ============================================= */

      if (String(respuesta?.code) === '500') {

        Swal.fire({
          title: 'Error',
          text: 'No fue posible consultar el servicio de personal.',
          icon: 'error'
        });

        return;
      }

      if (
        String(respuesta?.code) !== '200' ||
        !respuesta?.data
      ) {

        Swal.fire({
          title: 'Personal no encontrado',
          text: 'No se encontraron datos para el DNI ingresado.',
          icon: 'warning'
        });

        return;
      }

      const persona = respuesta.data;

      const dniPersona = Number(
        persona.DNI ?? persona.dni
      );

      if (
        !persona.nombre ||
        !persona.apellido ||
        !Number.isInteger(dniPersona) ||
        dniPersona !== Number(dni)
      ) {

        Swal.fire({
          title: 'Atención',
          text: 'El servicio no devolvió datos válidos del personal solicitado.',
          icon: 'warning'
        });

        return;
      }

      /* =============================================
         NORMALIZAR RESPUESTA
      ============================================= */

      const resultado = {

        code: '200',

        tipoPersonal: this.tipoPersonal,

        data: {

          nombre: String(persona.nombre).trim(),

          apellido: String(persona.apellido).trim(),

          DNI: dniPersona,

          jerarquia:
            this.tipoPersonal === 'CONTRATADO'
              ? 'CONTRATADO'
              : String(persona.jerarquia ?? '').trim(),

          plaza:
            this.tipoPersonal === 'CONTRATADO'
              ? ''
              : String(persona.plaza ?? '').trim(),

          domicilio:
            String(persona.domicilio ?? '').trim()

        }
      };

      /* =============================================
         ENVIAR DATOS AL COMPONENTE PADRE
      ============================================= */

      this.filter.emit(resultado);

    } catch (error) {

      console.error('Error al buscar personal DTI:', error);

      Swal.fire({
        title: 'Error',
        text: 'Ocurrió un error al consultar los datos del personal.',
        icon: 'error'
      });

    } finally {

      this.cargando = false;
    }
  }
}