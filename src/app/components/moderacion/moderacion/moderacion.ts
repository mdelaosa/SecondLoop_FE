import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Brand } from '../../brand/brand';
import { AuthSessionService } from '../../../services/auth-session.service';
import { ModerationMockDataService } from '../../../services/moderation-mock-data.service';

@Component({
  selector: 'app-moderacion',
  imports: [Brand, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './moderacion.html',
  styleUrl: './moderacion.scss',
})
export class ModeracionShell {
  private readonly router = inject(Router);
  private readonly session = inject(AuthSessionService);
  private readonly moderationData = inject(ModerationMockDataService);

  readonly role = this.session.role;
  readonly pendingCount = () =>
    this.moderationData.reports().filter((report) => report.estado === 'PENDIENTE').length;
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
        return 'Administradora';
      case 'MODERADOR':
        return 'Moderadora';
      default:
        return 'Sin sesión';
    }
  }

  logout(): void {
    this.session.logout();
    this.userMenuOpen.set(false);
    this.mobileMenuOpen.set(false);
    void this.router.navigateByUrl('/');
  }
}
