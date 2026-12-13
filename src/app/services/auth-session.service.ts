import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Rol } from '../models/rol';
import { AuthService } from './auth.service';
import { ArticuloFormModalService } from './articulo-form-modal.service';
import { PerfilUsuarioSesion, ServiceAuth } from './service-auth';
import { SocketService } from './socket.service';
import { tokenVigente } from '../utils/token';

@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  private readonly auth = inject(ServiceAuth);
  private readonly messagingAuth = inject(AuthService);
  private readonly socket = inject(SocketService);
  private readonly formularioArticulo = inject(ArticuloFormModalService);
  private readonly roleState = signal<Rol | null>(null);
  private readonly profileState = signal<PerfilUsuarioSesion | null>(null);
  readonly role = this.roleState.asReadonly();
  readonly profile = this.profileState.asReadonly();

  setAuthenticated(token: string, profile: PerfilUsuarioSesion): void {
    const tokenAnterior = this.messagingAuth.token();
    if (tokenAnterior && tokenAnterior !== token) {
      this.socket.desconectar();
    }
    this.messagingAuth.setAuthenticated(token, profile.rol);
    this.profileState.set(profile);
    this.roleState.set(profile.rol);
  }

  /** Refleja en la sesión (navbar, etc.) los cambios guardados desde "Editar perfil". */
  updateProfile(changes: Partial<Omit<PerfilUsuarioSesion, 'rol'>>): void {
    this.profileState.update((profile) => (profile ? { ...profile, ...changes } : profile));
  }

  validarSesion(): boolean {
    const token = this.messagingAuth.token();
    if (!token) {
      return false;
    }
    if (!tokenVigente(token)) {
      this.logout();
      return false;
    }
    return true;
  }

  async resolveRole(): Promise<Rol | null> {
    const token = this.messagingAuth.token();
    if (!token) {
      this.logout();
      return null;
    }
    if (!this.validarSesion()) {
      return null;
    }

    const profile = this.profileState();
    if (profile) {
      this.messagingAuth.setAuthenticated(token, profile.rol);
      return profile.rol;
    }

    try {
      const profile = await this.auth.obtenerPerfilUsuario(token);
      if (this.messagingAuth.token() !== token || !this.validarSesion()) {
        return null;
      }
      if (!profile) {
        this.logout();
        return null;
      }
      this.profileState.set(profile);
      this.roleState.set(profile.rol);
      this.messagingAuth.setAuthenticated(token, profile.rol);
      return profile.rol;
    } catch (error) {
      if (this.messagingAuth.token() !== token || !this.validarSesion()) {
        return null;
      }
      if (error instanceof HttpErrorResponse && [401, 403, 404].includes(error.status)) {
        this.logout();
        return null;
      }
      throw error;
    }
  }

  logout(): void {
    this.formularioArticulo.cerrar();
    this.socket.desconectar();
    this.messagingAuth.logout();
    this.roleState.set(null);
    this.profileState.set(null);
  }
}
