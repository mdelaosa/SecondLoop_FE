export type Rol = 'USUARIO' | 'MODERADOR' | 'ADMINISTRADOR';

export function isRol(value: unknown): value is Rol {
  return value === 'USUARIO' || value === 'MODERADOR' || value === 'ADMINISTRADOR';
}
