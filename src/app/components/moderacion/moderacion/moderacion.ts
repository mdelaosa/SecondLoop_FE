import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Brand } from '../../brand/brand';
import { AuthSessionService } from '../../../services/auth-session.service';
import { SocketService } from '../../../services/socket.service';

@Component({
  selector: 'app-moderacion',
  imports: [Brand, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './moderacion.html',
  styleUrl: './moderacion.scss',
})
export class ModeracionShell {
  private readonly router = inject(Router);
  private readonly session = inject(AuthSessionService);
  private readonly socket = inject(SocketService);

  readonly role = this.session.role;
  readonly profile = this.session.profile;
  readonly pendingCount = () => '—';
  readonly mobileMenuOpen = signal(false);
  readonly userMenuOpen = signal(false);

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

  roleLabel(): string {
    switch (this.role()) {
      case 'USUARIO':
        return 'Usuario';
      case 'ADMINISTRADOR':
        return 'Administrador';
      case 'MODERADOR':
        return 'Moderador';
      default:
        return 'Sin sesión';
    }
  }

  accountName(): string {
    const profile = this.profile();
    const fullName = [profile?.nombre, profile?.apellidos].filter(Boolean).join(' ').trim();
    return fullName || profile?.username || 'Cuenta';
  }

  accountSubtitle(): string {
    const username = this.profile()?.username;
    return username ? `@${username} · ${this.roleLabel()}` : this.roleLabel();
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
