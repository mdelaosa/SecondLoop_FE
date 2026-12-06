import { Service, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { IUser } from '../interfaces/iuser';
import { firstValueFrom } from 'rxjs';
import { isRol, Rol } from '../models/rol';
import { API_BASE_URL } from './api-url';

export interface PerfilUsuarioSesion {
    nombre: string;
    apellidos: string;
    username: string;
    foto: string | null;
    rol: Rol;
}

@Service()
export class ServiceAuth {
    private httpClient = inject(HttpClient)

    registrarUsuario(user: IUser) {
        return firstValueFrom(this.httpClient.post<IUser>(`${API_BASE_URL}/auth/registro`, user))
    }

    loginUsuario(email: string, password: string): Promise<{ token: string }> {
        return firstValueFrom(this.httpClient.post<{ token: string }>(`${API_BASE_URL}/auth/login`, {
            email,
            password,
        }))
    }

    async obtenerPerfilUsuario(token: string): Promise<PerfilUsuarioSesion | null> {
        const response = await firstValueFrom(
            this.httpClient.get<{
                usuario?: {
                    nombre?: unknown;
                    apellidos?: unknown;
                    username?: unknown;
                    foto?: unknown;
                    rol?: unknown;
                };
            }>(`${API_BASE_URL}/usuarios/perfil`, {
                headers: new HttpHeaders({ authorization: token }),
            }),
        );
        const usuario = response.usuario;
        if (!usuario || !isRol(usuario.rol)) {
            return null;
        }

        return {
            nombre: typeof usuario.nombre === 'string' ? usuario.nombre : '',
            apellidos: typeof usuario.apellidos === 'string' ? usuario.apellidos : '',
            username: typeof usuario.username === 'string' ? usuario.username : '',
            foto: typeof usuario.foto === 'string' ? usuario.foto : null,
            rol: usuario.rol,
        };
    }

    async obtenerRolUsuario(token: string): Promise<Rol | null> {
        return (await this.obtenerPerfilUsuario(token))?.rol ?? null;
    }
}
 