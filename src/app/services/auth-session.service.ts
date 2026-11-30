import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Rol } from '../models/rol';
import { ServiceAuth } from './service-auth';

@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  private readonly auth = inject(ServiceAuth);
  private readonly roleState = signal<Rol | null>(null);
  readonly role = this.roleState.asReadonly();

  setAuthenticated(token: string, role: Rol): void {
    localStorage.setItem('token', token);
    this.roleState.set(role);
  }

  async resolveRole(): Promise<Rol | null> {
    const token = localStorage.getItem('token');
    if (!token) {
      this.roleState.set(null);
      return null;
    }

    if (this.roleState()) {
      return this.roleState();
    }

    try {
      const role = await this.auth.obtenerRolUsuario(token);
      if (!role) {
        this.logout();
        return null;
      }
      this.roleState.set(role);
      return role;
    } catch (error) {
      if (error instanceof HttpErrorResponse && [401, 403, 404].includes(error.status)) {
        this.logout();
        return null;
      }
      throw error;
    }
  }

  logout(): void {
    localStorage.removeItem('token');
    this.roleState.set(null);
  }
}
