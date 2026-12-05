import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { Footer } from './components/footer/footer';
import { Navbar } from './components/navbar/navbar';
import { AuthService } from './services/auth.service';
import { SocketService } from './services/socket.service';

@Component({
  selector: 'app-root',
  imports: [Footer, Navbar, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly socket = inject(SocketService);
  private readonly router = inject(Router);

  readonly userRole = this.auth.rol;

  ngOnInit(): void {
    // Al recargar la página el rol no está en el token: se recupera de la sesión guardada.
    void this.auth.cargarPerfil();
  }

  cerrarSesion(): void {
    // El socket se abrió con el token de este usuario: si sobrevive al cierre, el siguiente
    // usuario hereda su handshake y sus salas.
    this.socket.desconectar();
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
