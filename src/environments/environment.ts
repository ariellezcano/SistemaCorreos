export const environment = {
  production: false,

  // API SISTEMA GESTION DTI - DESARROLLO

  // Desarrollo HTTPS - Base de datos local y real
  URL: 'https://localhost:7117/api/',

  // API PERSONAS

  URLPersona: 'http://10.125.31.23/api_sistemas/policia',

  URLContratado: 'https://policiadigital.chaco.gob.ar:9090/api_sistemas/contratado/getDniContratado/,',

  // API UNIDADES

  URLUnidades: 'http://10.125.31.23/api_mesaEntrada/',

  // API REGISTRO DE USUARIOS - POLICIA DIGITAL

  URLRegBus: 'https://policiadigital.chaco.gob.ar:9090/api_registroUsuario/',

  // CONFIGURACIONES ANTERIORES

  //URLUnidad: 'http://10.125.31.23/api_sistemas/getUnidades/?nombre=', //no ocupo

  //PolDigitalUrl: 'https://policiadigital.chaco.gob.ar:9090/api_registroUsuario/usuario/find/', //no ocupo
};
