import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { Footer } from './components/footer/footer';
import { Navbar } from './components/navbar/navbar';
import { Articulo } from './models/articulo';
import { ArticuloForm } from './shared/articulo-form/articulo-form';
import { ArticuloFormModalService } from './services/articulo-form-modal.service';
import { AuthSessionService } from './services/auth-session.service';
import { SocketService } from './services/socket.service';

@Component({
  selector: 'app-root',
  imports: [Footer, Navbar, RouterOutlet, ArticuloForm],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly router = inject(Router);
  private readonly session = inject(AuthSessionService);
  private readonly socket = inject(SocketService);
  readonly isManagementRoute = signal(this.isManagementPath(this.router.url));
  readonly userRole = this.session.role;
  protected readonly formularioArticulo = inject(ArticuloFormModalService);

  constructor() {
    void this.session.resolveRole().catch((error: unknown) => {
      console.error('No se pudo restaurar la sesión del usuario.', error);
    });

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        this.isManagementRoute.set(this.isManagementPath(event.urlAfterRedirects));
      });
  }

  private isManagementPath(url: string): boolean {
    return url.startsWith('/moderacion') || url.startsWith('/administracion');
  }

  /** Tras crear un artículo se lleva al usuario a su detalle. */
  protected articuloCreado(articulo: Articulo): void {
    this.formularioArticulo.cerrar();
    void this.router.navigate(['/articulo', articulo.id]);
  }

  cerrarSesion(): void {
    this.formularioArticulo.cerrar();
    this.socket.desconectar();
    this.session.logout();
    void this.router.navigateByUrl('/');
  }
}
