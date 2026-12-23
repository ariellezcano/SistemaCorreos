export interface NavbarConfig {
  titulo: string;
  links: {
    label: string;
    route: string;
  }[];
}

export const NAVBAR_CONFIG: Record<string, NavbarConfig> = {
  principal: {
    titulo: 'SISTEMA DE GESTION - DTI',
    links: [],
  },

  correos: {
    titulo: 'PANEL DE CORREOS POLICIALES Y SISTEMAS NACIONALES',
    links: [
      {
        label: 'Solicitantes',
        route: '/pages/lst_usuario_solicitante',
      },
      {
        label: 'Correo Institucional',
        route: '/pages/lst_correos_institucionales',
      },
      {
        label: 'Sistemas Federales',
        route: '/pages/lst_plataforma',
      },
      {
        label: 'Reclamos',
        route: '/pages/lst_reclamos',
      },
    ],
  },

  usuarios: {
    titulo: 'USUARIOS PARA USO DEL SISTEMA',
    links: [
      {
        label: 'Usuarios',
        route: '/pages/lst_usuario',
      },
    ],
  },

  sistemas: {
    titulo: 'SISTEMAS INTERNOS POLICIALES',
    links: [
      {
        label: 'Solicitudes de Desarrollo',
        route: '/pages/lst_solicitudes',
      },
      {
        label: 'Sistemas',
        route: '/pages/lst_sistemas',
      },
      {
        label: 'Mantenimiento Preventivo',
        route: '/pages/lst_mantenimiento',
      },
    ],
  },

  insumos: {
    titulo: 'CONTROL DE INSUMOS',
    links: [
      {
        label: 'Marcas',
        route: '/pages/lst_marcas',
      },
      {
        label: 'Modelos',
        route: '/pages/lst_modelos',
      },
      {
        label: 'Tipos de Insumos',
        route: '/pages/lst_tipoEquipo',
      },
      {
        label: 'Proveedores',
        route: '/pages/lst_proveedor',
      },
      {
        label: 'Equipamientos',
        route: '/pages/lst_equipamientos',
      },
    ],
  },

  conexiones: {
    titulo: 'CONEXIONES Y RECLAMOS SERVICIO DE INTERNET',
    links: [
      {
        label: 'Conexiones',
        route: '/pages/lst_conexiones',
      },
      {
        label: 'Solicitudes / Reclamos',
        route: '/pages/lst_solicitudReclamo',
      },
    ],
  },

  novedades: {
    titulo: 'NOVEDADES DIARIAS - DTI',
    links: [
      {
        label: 'Novedades',
        route: '/pages/lst_novedadesDTI',
      },
      {
        label: 'Tipos de Novedades',
        route: '/pages/lst_tipoNovedad',
      },
    ],
  },

  // ==========================================
  // GESTION DEL PERSONAL DTI
  // ==========================================

  personal: {
    titulo: 'GESTIÓN DE PERSONAL DTI',
    links: [
      {
        label: 'Panel de Personal',
        route: '/pages/panel_personal',
      },
      // {
      //   label: 'Personal Policial',
      //   route: '/pages/lst_personal_dti',
      // },
      // {
      //   label: 'Licencias',
      //   route: '/pages/lst_licencias',
      // },
      // {
      //   label: 'Grupos de turno',
      //   route: '/pages/abm_grupos_turno',
      // },
      // {
      //   label: 'Configuración de servicios',
      //   route: '/pages/abm_configuracion_servicio',
      // },
      // {
      //   label: 'Rotación de turnos',
      //   route: '/pages/abm_rotacion_turno',
      // },
      // {
      //   label: 'Servicios DTI',
      //   route: '/pages/abm_servicios_dti',
      // },
    ],
  },

  servicios: {
    titulo: 'GESTIÓN DE PERSONAL DTI - LISTA DE PERSONAL',
    links: [
      {
        label: 'Panel de Personal',
        route: '/pages/panel_personal',
      },

      {
        label: 'Configuración de servicios',
        route: '/pages/abm_configuracion_servicio',
      },
      {
        label: 'Rotación de turnos',
        route: '/pages/abm_rotacion_turno',
      },
      {
        label: 'Lista Semanal',
        route: '/pages/abm_servicios_dti',
      },
    ],
  },

  reportes: {
    titulo: 'REPORTES DEL SISTEMA',
    links: [],
  },
};
