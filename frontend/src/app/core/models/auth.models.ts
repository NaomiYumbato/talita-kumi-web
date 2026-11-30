export interface LoginRequest {
  username?: string;
  usuario?: string;
  password: string;
}

export interface UsuarioDto {
  username: string;
  nombreCompleto: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token?: string;
  expiresAt?: string;
  user?: UsuarioDto;
  usuario?: string;
  username?: string;
  nombreCompleto?: string;
  mensaje?: string;
}

export interface PerfilResponse {
  usuario: string;
  nombreCompleto: string;
}

export interface ActualizarPerfilRequest {
  nuevoUsername?: string | null;
  nuevoUsuario?: string | null;
  nombreCompleto?: string | null;
  passwordActual?: string | null;
  nuevoPassword?: string | null;
  confirmarPassword?: string | null;
}

export interface ActualizarPerfilResponse {
  success: boolean;
  message: string;
  token?: string | null;
  user?: UsuarioDto;
  usuario?: string;
  nombreCompleto?: string;
  mensaje?: string;
}

export interface UserSession {
  usuario: string;
  nombreCompleto: string;
  token: string;
}
