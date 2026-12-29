import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { LstUsuariosComponent } from './lst/lst-usuarios/lst-usuarios.component';
import { PagesComponent } from './pages.component';
import { BusquedaPersonaComponent } from './componentes/busqueda-persona/busqueda-persona.component';
import { PanelHabilitacionComponent } from './componentes/panel-habilitacion/panel-habilitacion.component';
import { LstUsuarioSolicitanteComponent } from './lst/lst-usuario-solicitante/lst-usuario-solicitante.component';
import { AbmUsuarioSolicitanteComponent } from './frm-abm/abm-usuario-solicitante/abm-usuario-solicitante.component';
import { AbmCorreoInstitucionalComponent } from './frm-abm/abm-correo-institucional/abm-correo-institucional.component';
import { LstCorreoInstitucionalComponent } from './lst/lst-correo-institucional/lst-correo-institucional.component';
import { AbmPlataformaComponent } from './frm-abm/abm-plataforma/abm-plataforma.component';
import { LstPlataformasComponent } from './lst/lst-plataformas/lst-plataformas.component';
import { AbmActualizacionplataformaComponent } from './frm-abm/abm-actualizacionplataforma/abm-actualizacionplataforma.component';
import { LstReclamosComponent } from './lst/lst-reclamos/lst-reclamos.component';
import { AbmReclamosComponent } from './frm-abm/abm-reclamos/abm-reclamos.component';
import { PanelSeleccionComponent } from './componentes/panel-seleccion/panel-seleccion.component';
import { LstSistemasComponent } from './lst/lst-sistemas/lst-sistemas.component';
import { AbmSistemasComponent } from './frm-abm/abm-sistemas/abm-sistemas.component';
import { PanelEnDesarrolloComponent } from './componentes/panel-en-desarrollo/panel-en-desarrollo.component';
import { LstConexionesComponent } from './lst/lst-conexiones/lst-conexiones.component';
import { AbmConexionesComponent } from './frm-abm/abm-conexiones/abm-conexiones.component';
import { LstSolicitudReclamoComponent } from './lst/lst-solicitud-reclamo/lst-solicitud-reclamo.component';
import { AbmSolicitudReclamoComponent } from './frm-abm/abm-solicitud-reclamo/abm-solicitud-reclamo.component';
import { LstNovedadesDTIComponent } from './lst/lst-novedades-dti/lst-novedades-dti.component';
import { AbmNovedadesDtiComponent } from './frm-abm/abm-novedades-dti/abm-novedades-dti.component';
import { LstTiponovedadComponent } from './lst/lst-tiponovedad/lst-tiponovedad.component';
import { AbmTiponovedadComponent } from './frm-abm/abm-tiponovedad/abm-tiponovedad.component';
import { AbmCambioTitularComponent } from './frm-abm/abm-cambio-titular/abm-cambio-titular.component';
import { LstMarcaComponent } from './lst/lst-marca/lst-marca.component';
import { AbmMarcaComponent } from './frm-abm/abm-marca/abm-marca.component';
import { LstModeloComponent } from './lst/lst-modelo/lst-modelo.component';
import { AbmModeloComponent } from './frm-abm/abm-modelo/abm-modelo.component';
import { LstTipoEquipoComponent } from './lst/lst-tipo-equipo/lst-tipo-equipo.component';
import { AbmTipoEquipoComponent } from './frm-abm/abm-tipo-equipo/abm-tipo-equipo.component';
import { LstProveedorComponent } from './lst/lst-proveedor/lst-proveedor.component';
import { AbmProveedorComponent } from './frm-abm/abm-proveedor/abm-proveedor.component';
import { LstEquipamientosComponent } from './lst/lst-equipamientos/lst-equipamientos.component';
import { AbmEquipamientosComponent } from './frm-abm/abm-equipamientos/abm-equipamientos.component';
import { AbmAsignacionEquipoComponent } from './frm-abm/abm-asignacion-equipo/abm-asignacion-equipo.component';
import { FrmDetalleEntregaComponent } from './frm-abm/frm-detalle-entrega/frm-detalle-entrega.component';
import { AuthGuard } from './compartido/guards/auth.guard';
import { LstMantenimientoComponent } from './lst/lst-mantenimiento/lst-mantenimiento.component';
import { AbmMantenimientoComponent } from './frm-abm/abm-mantenimiento/abm-mantenimiento.component';
import { LstSolicitudesComponent } from './lst/lst-solicitudes/lst-solicitudes.component';
import { AbmSolicitudesComponent } from './frm-abm/abm-solicitudes/abm-solicitudes.component';
import { PanelSeleccionReportesComponent } from './componentes/panel-seleccion-reportes/panel-seleccion-reportes.component';
import { AbmGeneracionReciboComponent } from './frm-abm/reportes/abm-generacion-recibo/abm-generacion-recibo.component';
import { LstPersonalDtiComponent } from './lst/lst-personal-dti/lst-personal-dti.component';
import { AbmPersonalDtiComponent } from './frm-abm/abm-personal-dti/abm-personal-dti.component';
import { AbmLicenciasComponent } from './frm-abm/abm-licencias/abm-licencias.component';
import { AbmDetalleLicenciasComponent } from './frm-abm/abm-detalle-licencias/abm-detalle-licencias.component';
import { AbmCalendarioInhabilComponent } from './frm-abm/abm-calendario-inhabil/abm-calendario-inhabil.component';
import { PanelSeleccionPersonalComponent } from './componentes/panel-seleccion-personal/panel-seleccion-personal.component';
import { LstLicenciasComponent } from './lst/lst-licencias/lst-licencias.component';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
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

const routes: Routes = [
  {
    path: '',
    component: PagesComponent,
    children: [
      {
        path: '',
        redirectTo: 'principal',
        pathMatch: 'full',
      },

      {
        path: 'principal',
        component: PanelSeleccionComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'pagina_en_desarrollo',
        component: PanelEnDesarrolloComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_usuario',
        component: LstUsuariosComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'habilitar_usuario',
        component: PanelHabilitacionComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_usuario_solicitante',
        component: LstUsuarioSolicitanteComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'agregar_solicitante',
        component: AbmUsuarioSolicitanteComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'agregar_solicitante/:id',
        component: AbmUsuarioSolicitanteComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'agregar_correo/:id',
        component: AbmCorreoInstitucionalComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_correos_institucionales',
        component: LstCorreoInstitucionalComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'plataformas/:id',
        component: AbmPlataformaComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_plataforma',
        component: LstPlataformasComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_plataforma/:id',
        component: AbmActualizacionplataformaComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_reclamos',
        component: LstReclamosComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_reclamos',
        component: AbmReclamosComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_sistemas',
        component: LstSistemasComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_sistemas/:id',
        component: AbmSistemasComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_conexiones',
        component: LstConexionesComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_conexiones/:id',
        component: AbmConexionesComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_solicitudReclamo',
        component: LstSolicitudReclamoComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_solicitudReclamo/:id',
        component: AbmSolicitudReclamoComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_novedadesDTI',
        component: LstNovedadesDTIComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_novedadesDTI/:id',
        component: AbmNovedadesDtiComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_tipoNovedad',
        component: LstTiponovedadComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_tipoNovedad/:id',
        component: AbmTiponovedadComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_cambiarTitular/:id',
        component: AbmCambioTitularComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_marcas',
        component: LstMarcaComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_marcas/:id',
        component: AbmMarcaComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_modelos',
        component: LstModeloComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_modelos/:id',
        component: AbmModeloComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_tipoEquipo',
        component: LstTipoEquipoComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_tipoEquipo/:id',
        component: AbmTipoEquipoComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_proveedor',
        component: LstProveedorComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_proveedor/:id',
        component: AbmProveedorComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_equipamientos',
        component: LstEquipamientosComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_equipamiento/:id',
        component: AbmEquipamientosComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_asignacion/:id',
        component: AbmAsignacionEquipoComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'detalle_entrega/:id',
        component: FrmDetalleEntregaComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_mantenimiento',
        component: LstMantenimientoComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_mantenimiento/:id',
        component: AbmMantenimientoComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'lst_solicitudes',
        component: LstSolicitudesComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_solicitudes/:id',
        component: AbmSolicitudesComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'panel_reportes',
        component: PanelSeleccionReportesComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'panel_recibo',
        component: AbmGeneracionReciboComponent,
        canActivate: [AuthGuard],
      },

      // ==========================================
      // PANEL DE PERSONAL DTI
      // ==========================================

      {
        path: 'panel_personal',
        component: PanelSeleccionPersonalComponent,
        canActivate: [AuthGuard],
      },

      // ==========================================
      // PERSONAL DE LA UNIDAD
      // ==========================================

      {
        path: 'lst_personal_dti',
        component: LstPersonalDtiComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_personal_dti/:id',
        component: AbmPersonalDtiComponent,
        canActivate: [AuthGuard],
      },

      // ==========================================
      // LISTADO GENERAL DE LICENCIAS
      // ==========================================

      {
        path: 'lst_licencias',
        component: LstLicenciasComponent,
        canActivate: [AuthGuard],
      },

      // ==========================================
      // LICENCIAS INDIVIDUALES
      // ==========================================

      {
        path: 'abm_licencias/:id',
        component: AbmLicenciasComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_detalle_licencias/:id',
        component: AbmDetalleLicenciasComponent,
        canActivate: [AuthGuard],
      },

      // ==========================================
      // CALENDARIO DE DIAS INHABILES
      // ==========================================

      {
        path: 'abm_calendario_inhabil',
        component: AbmCalendarioInhabilComponent,
        canActivate: [AuthGuard],
      },

      // =====================================================
      // GRUPOS DE TURNO
      // =====================================================

      {
        path: 'abm_grupos_turno',
        component: AbmGruposTurnoComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_configuracion_servicio',
        component: AbmConfiguracionServicioComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_rotacion_turno',
        component: AbmRotacionTurnoComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'abm_servicios_dti',
        component: AbmServiciosDtiComponent,
        canActivate: [AuthGuard],
      },

      // ==========================================
      // REPORTES DE PERSONAL DTI
      // ==========================================

      // ==========================================
      // REPORTES DE PERSONAL DTI
      // ==========================================

      {
        path: 'reportes_personal',
        component: PanelSeleccionReportesPersonalComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'reportes_personal_historial',
        component: ReportesPersonalComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'reportes_personal_licencias',
        component: ReporteLicenciasComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'reportes_personal_estadisticas',
        component: EstadisticasPersonalComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'reportes_personal_balance',
        component: BalanceServiciosComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'reportes_personal_disponibilidad',
        component: DisponibilidadPersonalComponent,
        canActivate: [AuthGuard],
      },
      {
        path: 'reportes_personal_planilla_anual',
        component: PlanillaAnualLicenciasComponent,
        canActivate: [AuthGuard],
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule, CommonModule, FormsModule],
})
export class PagesRoutingModule {}
