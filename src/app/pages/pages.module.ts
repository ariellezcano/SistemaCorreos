import { FilBusquedaPersonalDtiComponent } from './componentes/fil-busqueda-personal-dti/fil-busqueda-personal-dti.component';
import { PagesComponent } from './pages.component';
import { PagesRoutingModule } from './pages.routing.module';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { LstUsuariosComponent } from './lst/lst-usuarios/lst-usuarios.component';
import { FilUsuariosComponent } from './filtros/fil-usuarios/fil-usuarios.component';
import { CommonModule } from '@angular/common';
import { PanelHabilitacionComponent } from './componentes/panel-habilitacion/panel-habilitacion.component';
import { BusquedaPersonaComponent } from './componentes/busqueda-persona/busqueda-persona.component';
import { ComboRolComponent } from './componentes/combo-rol/combo-rol.component';
import { NavbarComponent } from './compartido/navbar/navbar.component';
import { LstUsuarioSolicitanteComponent } from './lst/lst-usuario-solicitante/lst-usuario-solicitante.component';
import { FilUsuarioSolicitanteComponent } from './filtros/fil-usuario-solicitante/fil-usuario-solicitante.component';
import { AbmUsuarioSolicitanteComponent } from './frm-abm/abm-usuario-solicitante/abm-usuario-solicitante.component';
import { FilBusquedaSolicitanteComponent } from './componentes/fil-busqueda-solicitante/fil-busqueda-solicitante.component';
import { FilAutocompletadoUnidadComponent } from './componentes/fil-autocompletado-unidad/fil-autocompletado-unidad.component';
import { AutocompleteLibModule } from 'angular-ng-autocomplete';
import { AbmCorreoInstitucionalComponent } from './frm-abm/abm-correo-institucional/abm-correo-institucional.component';
import { LstCorreoInstitucionalComponent } from './lst/lst-correo-institucional/lst-correo-institucional.component';
import { FilCorreosInstitucionalesComponent } from './filtros/fil-correos-institucionales/fil-correos-institucionales.component';
import { AbmPlataformaComponent } from './frm-abm/abm-plataforma/abm-plataforma.component';
import { FilPlataformasComponent } from './filtros/fil-plataformas/fil-plataformas.component';
import { LstPlataformasComponent } from './lst/lst-plataformas/lst-plataformas.component';
import { AbmActualizacionplataformaComponent } from './frm-abm/abm-actualizacionplataforma/abm-actualizacionplataforma.component';
import { AbmReclamosComponent } from './frm-abm/abm-reclamos/abm-reclamos.component';
import { LstReclamosComponent } from './lst/lst-reclamos/lst-reclamos.component';
import { FilReclamosComponent } from './filtros/fil-reclamos/fil-reclamos.component';
import { FooterComponent } from './compartido/footer/footer.component';
import { FilBusquedaPlataformaComponent } from './componentes/fil-busqueda-plataforma/fil-busqueda-plataforma.component';
import { PanelSeleccionComponent } from './componentes/panel-seleccion/panel-seleccion.component';
import { FilSistemasComponent } from './filtros/fil-sistemas/fil-sistemas.component';
import { LstSistemasComponent } from './lst/lst-sistemas/lst-sistemas.component';
import { AbmSistemasComponent } from './frm-abm/abm-sistemas/abm-sistemas.component';
import { PanelEnDesarrolloComponent } from './componentes/panel-en-desarrollo/panel-en-desarrollo.component';
import { FilConexionesComponent } from './filtros/fil-conexiones/fil-conexiones.component';
import { LstConexionesComponent } from './lst/lst-conexiones/lst-conexiones.component';
import { AbmConexionesComponent } from './frm-abm/abm-conexiones/abm-conexiones.component';
import { FilSolicitudReclamoComponent } from './filtros/fil-solicitud-reclamo/fil-solicitud-reclamo.component';
import { AbmSolicitudReclamoComponent } from './frm-abm/abm-solicitud-reclamo/abm-solicitud-reclamo.component';
import { LstSolicitudReclamoComponent } from './lst/lst-solicitud-reclamo/lst-solicitud-reclamo.component';
import { LstNovedadesDTIComponent } from './lst/lst-novedades-dti/lst-novedades-dti.component';
import { LstTiponovedadComponent } from './lst/lst-tiponovedad/lst-tiponovedad.component';
import { AbmTiponovedadComponent } from './frm-abm/abm-tiponovedad/abm-tiponovedad.component';
import { AbmNovedadesDtiComponent } from './frm-abm/abm-novedades-dti/abm-novedades-dti.component';
import { FilNovedadesDtiComponent } from './filtros/fil-novedades-dti/fil-novedades-dti.component';
import { FilTipoNovedadComponent } from './filtros/fil-tipo-novedad/fil-tipo-novedad.component';
import { AbmCambioTitularComponent } from './frm-abm/abm-cambio-titular/abm-cambio-titular.component';
import { LstMarcaComponent } from './lst/lst-marca/lst-marca.component';
import { FilMarcaComponent } from './filtros/fil-marca/fil-marca.component';
import { AbmMarcaComponent } from './frm-abm/abm-marca/abm-marca.component';
import { LstModeloComponent } from './lst/lst-modelo/lst-modelo.component';
import { FilModeloComponent } from './filtros/fil-modelo/fil-modelo.component';
import { AbmModeloComponent } from './frm-abm/abm-modelo/abm-modelo.component';
import { FilTipoEquipoComponent } from './filtros/fil-tipo-equipo/fil-tipo-equipo.component';
import { AbmTipoEquipoComponent } from './frm-abm/abm-tipo-equipo/abm-tipo-equipo.component';
import { LstTipoEquipoComponent } from './lst/lst-tipo-equipo/lst-tipo-equipo.component';
import { LstProveedorComponent } from './lst/lst-proveedor/lst-proveedor.component';
import { AbmProveedorComponent } from './frm-abm/abm-proveedor/abm-proveedor.component';
import { FilProveedorComponent } from './filtros/fil-proveedor/fil-proveedor.component';
import { FilEquipamientosComponent } from './filtros/fil-equipamientos/fil-equipamientos.component';
import { AbmEquipamientosComponent } from './frm-abm/abm-equipamientos/abm-equipamientos.component';
import { LstEquipamientosComponent } from './lst/lst-equipamientos/lst-equipamientos.component';
import { AbmAsignacionEquipoComponent } from './frm-abm/abm-asignacion-equipo/abm-asignacion-equipo.component';
import { FrmDetalleEntregaComponent } from './frm-abm/frm-detalle-entrega/frm-detalle-entrega.component';
import { FilMantenimientoComponent } from './filtros/fil-mantenimiento/fil-mantenimiento.component';
import { LstMantenimientoComponent } from './lst/lst-mantenimiento/lst-mantenimiento.component';
import { AbmMantenimientoComponent } from './frm-abm/abm-mantenimiento/abm-mantenimiento.component';
import { FilSolicitudesComponent } from './filtros/fil-solicitudes/fil-solicitudes.component';
import { AbmSolicitudesComponent } from './frm-abm/abm-solicitudes/abm-solicitudes.component';
import { LstSolicitudesComponent } from './lst/lst-solicitudes/lst-solicitudes.component';
import { PanelSeleccionReportesComponent } from './componentes/panel-seleccion-reportes/panel-seleccion-reportes.component';
import { AbmGeneracionReciboComponent } from './frm-abm/reportes/abm-generacion-recibo/abm-generacion-recibo.component';
import { FilPersonalDtiComponent } from './filtros/fil-personal-dti/fil-personal-dti.component';
import { AbmPersonalDtiComponent } from './frm-abm/abm-personal-dti/abm-personal-dti.component';
import { LstPersonalDtiComponent } from './lst/lst-personal-dti/lst-personal-dti.component';
import { BusquedaPersonaDtiComponent } from './componentes/busqueda-persona-dti/busqueda-persona-dti.component';
import { AbmLicenciasComponent } from './frm-abm/abm-licencias/abm-licencias.component';
import { AbmDetalleLicenciasComponent } from './frm-abm/abm-detalle-licencias/abm-detalle-licencias.component';
import { AbmCalendarioInhabilComponent } from './frm-abm/abm-calendario-inhabil/abm-calendario-inhabil.component';
import { PanelSeleccionPersonalComponent } from './componentes/panel-seleccion-personal/panel-seleccion-personal.component';
import { LstLicenciasComponent } from './lst/lst-licencias/lst-licencias.component';
import { AbmGruposTurnoComponent } from './frm-abm/abm-grupos-turno/abm-grupos-turno.component';
import { AbmConfiguracionServicioComponent } from './frm-abm/abm-configuracion-servicio/abm-configuracion-servicio.component';
import { AbmRotacionTurnoComponent } from './frm-abm/abm-rotacion-turno/abm-rotacion-turno.component';
import { AbmServiciosDtiComponent } from './frm-abm/abm-servicios-dti/abm-servicios-dti.component';
import { ReportesPersonalComponent } from './frm-abm/reportes/reportes-personal/reportes-personal.component';
import { PanelSeleccionReportesPersonalComponent } from './componentes/panel-seleccion-reportes-personal/panel-seleccion-reportes-personal.component';
import { ReporteLicenciasComponent } from './frm-abm/reportes/reporte-licencias/reporte-licencias.component';
import { EstadisticasPersonalComponent } from './frm-abm/reportes/estadisticas-personal/estadisticas-personal.component';
import { BalanceServiciosComponent } from './frm-abm/reportes/balance-servicios/balance-servicios.component';
import { DisponibilidadPersonalComponent } from './frm-abm/reportes/disponibilidad-personal/disponibilidad-personal.component';
import { PlanillaAnualLicenciasComponent } from './frm-abm/reportes/planilla-anual-licencias/planilla-anual-licencias.component';

@NgModule({
  declarations: [
    PagesComponent,
    NavbarComponent,
    FooterComponent,
    LstUsuariosComponent,
    FilUsuariosComponent,
    PanelHabilitacionComponent,
    BusquedaPersonaComponent,
    ComboRolComponent,
    LstUsuarioSolicitanteComponent,
    FilUsuarioSolicitanteComponent,
    AbmUsuarioSolicitanteComponent,
    FilBusquedaSolicitanteComponent,
    FilAutocompletadoUnidadComponent,
    AbmCorreoInstitucionalComponent,
    LstCorreoInstitucionalComponent,
    FilCorreosInstitucionalesComponent,
    AbmPlataformaComponent,
    FilPlataformasComponent,
    LstPlataformasComponent,
    AbmActualizacionplataformaComponent,
    AbmReclamosComponent,
    LstReclamosComponent,
    FilReclamosComponent,
    FilBusquedaPlataformaComponent,
    PanelSeleccionComponent,
    FilSistemasComponent,
    LstSistemasComponent,
    AbmSistemasComponent,
    PanelEnDesarrolloComponent,
    FilConexionesComponent,
    LstConexionesComponent,
    AbmConexionesComponent,
    FilSolicitudReclamoComponent,
    AbmSolicitudReclamoComponent,
    LstSolicitudReclamoComponent,
    LstNovedadesDTIComponent,
    LstTiponovedadComponent,
    AbmTiponovedadComponent,
    AbmNovedadesDtiComponent,
    FilNovedadesDtiComponent,
    FilTipoNovedadComponent,
    AbmCambioTitularComponent,
    LstMarcaComponent,
    FilMarcaComponent,
    AbmMarcaComponent,
    LstModeloComponent,
    FilModeloComponent,
    AbmModeloComponent,
    FilTipoEquipoComponent,
    AbmTipoEquipoComponent,
    LstTipoEquipoComponent,
    LstProveedorComponent,
    AbmProveedorComponent,
    FilProveedorComponent,
    AbmEquipamientosComponent,
    LstEquipamientosComponent,
    FilEquipamientosComponent,
    AbmAsignacionEquipoComponent,
    FrmDetalleEntregaComponent,
    FilMantenimientoComponent,
    LstMantenimientoComponent,
    AbmMantenimientoComponent,
    FilSolicitudesComponent,
    AbmSolicitudesComponent,
    LstSolicitudesComponent,
    PanelSeleccionReportesComponent,
    AbmGeneracionReciboComponent,
    FilPersonalDtiComponent,
    FilBusquedaPersonalDtiComponent,
    AbmPersonalDtiComponent,
    LstPersonalDtiComponent,
    BusquedaPersonaDtiComponent,
    AbmLicenciasComponent,
    AbmDetalleLicenciasComponent,
    AbmCalendarioInhabilComponent,
    PanelSeleccionPersonalComponent,
    LstLicenciasComponent,
    AbmGruposTurnoComponent,
    AbmConfiguracionServicioComponent,
    AbmRotacionTurnoComponent,
    AbmServiciosDtiComponent,
    ReportesPersonalComponent,
    PanelSeleccionReportesPersonalComponent,
    ReporteLicenciasComponent,
    EstadisticasPersonalComponent,
    BalanceServiciosComponent,
    DisponibilidadPersonalComponent,
    PlanillaAnualLicenciasComponent
  ],

  imports: [
    CommonModule,

    PagesRoutingModule,

    FormsModule,

    ReactiveFormsModule,

    AutocompleteLibModule,
  ],

  providers: [],

  bootstrap: [PagesComponent],
})
export class PagesModule {}
