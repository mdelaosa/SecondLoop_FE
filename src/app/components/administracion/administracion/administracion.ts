import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthSessionService } from '../../../services/auth-session.service';
import { ReportesApiService } from '../../../services/reportes-api.service';
import { SocketService } from '../../../services/socket.service';
import { Brand } from '../../brand/brand';

@Component({
  selector: 'app-administracion',
  imports: [Brand, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './administracion.html',
  styleUrl: './administracion.scss',
})
export class Administracion {
  private readonly router = inject(Router);
  private readonly session = inject(AuthSessionService);
  private readonly reportesApi = inject(ReportesApiService);
  private readonly socket = inject(SocketService);

  readonly profile = this.session.profile;
  readonly pendingReportCount = this.reportesApi.pendingReportCount;
  readonly pendingCountError = this.reportesApi.pendingCountError;
  readonly mobileMenuOpen = signal(false);
  readonly userMenuOpen = signal(false);

  constructor() {
    void this.reportesApi.getPendingReports().catch(() => undefined);
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
    this.userMenuOpen.set(false);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  toggleUserMenu(): void {
    this.userMenuOpen.update((open) => !open);
  }

  accountName(): string {
    const profile = this.profile();
    const fullName = [profile?.nombre, profile?.apellidos].filter(Boolean).join(' ').trim();
    return fullName || profile?.username || 'Cuenta';
  }

  accountInitials(): string {
    const profile = this.profile();
    const fullName = [profile?.nombre, profile?.apellidos].filter(Boolean).join(' ').trim();
    const name = fullName || profile?.username || '';
    const parts = name.split(/[\s._-]+/).filter(Boolean);
    if (parts.length > 1) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase() || 'SL';
  }

  logout(): void {
    this.socket.desconectar();
    this.session.logout();
    this.userMenuOpen.set(false);
    this.mobileMenuOpen.set(false);
    void this.router.navigateByUrl('/');
  }
}
