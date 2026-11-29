import { Component } from '@angular/core';
import { Rol } from '../../../models/rol';

interface UsuarioAdmin {
  id: number;
  nombre: string;
  apellidos: string;
  username: string;
  email: string;
  rol: Rol;
  esta_activo: boolean;
  creado_en: string;
}

@Component({
  selector: 'app-admin-usuarios',
  imports: [],
  templateUrl: './admin-usuarios.html',
  styleUrl: './admin-usuarios.scss'
})
export class AdminUsuarios {
  busqueda = '';
  roles: Rol[] = ['USUARIO', 'MODERADOR', 'ADMINISTRADOR'];

  usuarios: UsuarioAdmin[] = [
    { id: 1, nombre: 'Laura', apellidos: 'Medina', username: 'lauramedina', email: 'laura@email.com', rol: 'USUARIO', esta_activo: true, creado_en: '12 mar 2024' },
    { id: 2, nombre: 'Carlos', apellidos: 'Muñoz', username: 'cmunoz', email: 'carlos@email.com', rol: 'MODERADOR', esta_activo: true, creado_en: '8 feb 2024' },
    { id: 3, nombre: 'Nuria', apellidos: 'Rojas', username: 'nrojas', email: 'nuria@email.com', rol: 'USUARIO', esta_activo: true, creado_en: '17 ene 2024' },
    { id: 4, nombre: 'Marco', apellidos: 'Silva', username: 'msilva', email: 'marco@email.com', rol: 'USUARIO', esta_activo: false, creado_en: '22 dic 2023' }
  ];

  get usuariosFiltrados(): UsuarioAdmin[] {
    const texto = this.busqueda.toLowerCase();
    return this.usuarios.filter(usuario =>
      `${usuario.nombre} ${usuario.apellidos} ${usuario.username} ${usuario.email}`.toLowerCase().includes(texto)
    );
  }

  iniciales(usuario: UsuarioAdmin): string {
    return (usuario.nombre[0] + usuario.apellidos[0]).toUpperCase();
  }

  buscar(evento: Event) {
    this.busqueda = (evento.target as HTMLInputElement).value;
  }

  cambiarRol(usuario: UsuarioAdmin, evento: Event) {
    usuario.rol = (evento.target as HTMLSelectElement).value as Rol;
  }

  alternarEstado(usuario: UsuarioAdmin) {
    usuario.esta_activo = !usuario.esta_activo;
  }
}

