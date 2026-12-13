import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Rol } from '../models/rol';
import { AuthService } from './auth.service';
import { PerfilUsuarioSesion, ServiceAuth } from './service-auth';

@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  private readonly auth = inject(ServiceAuth);
  private readonly messagingAuth = inject(AuthService);
  private readonly roleState = signal<Rol | null>(null);
  private readonly profileState = signal<PerfilUsuarioSesion | null>(null);
  readonly role = this.roleState.asReadonly();
  readonly profile = this.profileState.asReadonly();

  setAuthenticated(token: string, profile: PerfilUsuarioSesion): void {
    this.messagingAuth.setAuthenticated(token, profile.rol);
    this.profileState.set(profile);
    this.roleState.set(profile.rol);
  }

  /** Refleja en la sesión (navbar, etc.) los cambios guardados desde "Editar perfil". */
  updateProfile(changes: Partial<Omit<PerfilUsuarioSesion, 'rol'>>): void {
    this.profileState.update((profile) => (profile ? { ...profile, ...changes } : profile));
  }

  async resolveRole(): Promise<Rol | null> {
    const token = localStorage.getItem('token') ?? this.messagingAuth.token();
    if (!token) {
      this.roleState.set(null);
      this.profileState.set(null);
      this.messagingAuth.logout();
      return null;
    }

    const profile = this.profileState();
    if (profile) {
      this.messagingAuth.setAuthenticated(token, profile.rol);
      return profile.rol;
    }

    try {
      const profile = await this.auth.obtenerPerfilUsuario(token);
      if (!profile) {
        this.logout();
        return null;
      }
      this.profileState.set(profile);
      this.roleState.set(profile.rol);
      this.messagingAuth.setAuthenticated(token, profile.rol);
      return profile.rol;
    } catch (error) {
      if (error instanceof HttpErrorResponse && [401, 403, 404].includes(error.status)) {
        this.logout();
        return null;
      }
      throw error;
    }
  }

  logout(): void {
    this.messagingAuth.logout();
    this.roleState.set(null);
    this.profileState.set(null);
  }
}
