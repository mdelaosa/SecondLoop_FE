import { Service, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { IUser } from '../interfaces/iuser';
import { firstValueFrom } from 'rxjs';
import { isRol, Rol } from '../models/rol';

@Service()
export class ServiceAuth {
    private readonly baseUrl = 'http://localhost:3000/api';
    private httpClient = inject(HttpClient)

    registrarUsuario(user: IUser) {
        return firstValueFrom(this.httpClient.post<IUser>(`${this.baseUrl}/auth/registro`, user))
    }

    loginUsuario(email: string, password: string): Promise<{ token: string }> {
        return firstValueFrom(this.httpClient.post<{ token: string }>(`${this.baseUrl}/auth/login`, {
            email,
            password,
        }))
    }

    async obtenerRolUsuario(token: string): Promise<Rol | null> {
        const response = await firstValueFrom(
            this.httpClient.get<{ usuario?: { rol?: unknown } }>(`${this.baseUrl}/usuarios/perfil`, {
                headers: new HttpHeaders({ authorization: token }),
            }),
        );
        const role = response.usuario?.rol;
        return isRol(role) ? role : null;
    }
}
 