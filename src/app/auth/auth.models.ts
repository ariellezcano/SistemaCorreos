export interface LoginRequest {
  usuario: string;

  contrasenia: string;
}

export interface LoginResponse {
  token: string;

  tokenType: string;

  expiracion: string;

  expiraEn: number;

  idUsuario: number;

  usuarioRepo: number;

  nombre: string;

  apellido: string;

  idRol: number;

  rol: string;
}

export interface UsuarioAutenticado {
  idUsuario: number;

  usuarioRepo: number;

  nombre: string;

  apellido: string;

  idRol: number;

  rol: string;
}

export interface AuthError {
  code: number;

  msg: string;
}

export interface JwtPayload {
  sub?: string;

  jti?: string;

  iat?: number;

  nbf?: number;

  exp?: number;

  iss?: string;

  aud?: string | string[];

  idUsuario?: string;

  usuarioRepo?: string;

  idRol?: string;

  nombre?: string;

  apellido?: string;

  [key: string]: any;
}
