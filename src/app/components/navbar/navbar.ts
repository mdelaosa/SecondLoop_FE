import { Component, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Rol } from '../../models/rol';
import { ArticuloFormModalService } from '../../services/articulo-form-modal.service';
import { Brand } from '../brand/brand';
import { Notificaciones } from '../notificaciones/notificaciones';

@Component({
  imports: [Brand, Notificaciones, RouterLink],
  selector: 'app-navbar',
  styleUrl: './navbar.scss',
  templateUrl: './navbar.html',
})
export class Navbar {
  readonly userRole = input<Rol | null>(null);
  readonly cerrarSesion = output<void>();
  menuOpen = false;
  private readonly formularioArticulo = inject(ArticuloFormModalService);

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  closeMenu(): void {
    this.menuOpen = false;
  }

  vender(): void {
    this.closeMenu();
    this.formularioArticulo.abrir();
  }

  logout(): void {
    this.closeMenu();
    this.cerrarSesion.emit();
  }
}
