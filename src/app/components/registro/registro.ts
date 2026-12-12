import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ServiceAuth } from '../../services/service-auth';
import { FotoPerfil } from '../../shared/foto-perfil/foto-perfil';

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink, FotoPerfil],
  templateUrl: './registro.html',
  styleUrl: './registro.scss'
})
export class Registro {
  provincias = [
    'Álava', 'Albacete', 'Alicante', 'Almería', 'Asturias', 'Ávila',
    'Badajoz', 'Barcelona', 'Burgos', 'Cáceres', 'Cádiz', 'Cantabria',
    'Castellón', 'Ceuta', 'Ciudad Real', 'Córdoba', 'Cuenca', 'Gerona',
    'Granada', 'Guadalajara', 'Guipúzcoa', 'Huelva', 'Huesca', 'Islas Baleares',
    'Jaén', 'La Coruña', 'La Rioja', 'Las Palmas', 'León', 'Lérida',
    'Lugo', 'Madrid', 'Málaga', 'Melilla', 'Murcia', 'Navarra',
    'Orense', 'Palencia', 'Pontevedra', 'Salamanca', 'Santa Cruz de Tenerife',
    'Segovia', 'Sevilla', 'Soria', 'Tarragona', 'Teruel', 'Toledo',
    'Valencia', 'Valladolid', 'Vizcaya', 'Zamora', 'Zaragoza'
  ];

  ServicioAuth = inject(ServiceAuth);
  router = inject(Router);

  readonly mensajeExito = signal('');
  readonly mensajeError = signal('');

  /** Foto de perfil elegida; el back la recibe en el campo `imagenes` (multipart). */
  readonly foto = signal<File | null>(null);

  registroForm = new FormGroup({
    nombre: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    apellidos: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    username: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(3), Validators.pattern(/^\S+$/)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)] }),
    provincia: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    codigo_postal: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/^\d{5}$/)] })
  });

  async onSubmit(event: Event) {
    event.preventDefault();
    this.mensajeExito.set('');
    this.mensajeError.set('');
    const formValue = this.registroForm.getRawValue();

    const foto = this.foto();
    if (this.registroForm.invalid || !foto) {
      return;
    }

    const datos = new FormData();
    datos.append('nombre', formValue.nombre);
    datos.append('apellidos', formValue.apellidos);
    datos.append('username', formValue.username);
    datos.append('email', formValue.email);
    datos.append('password', formValue.password);
    datos.append('codigo_postal', formValue.codigo_postal);
    datos.append('localizacion', `${formValue.provincia}, ${formValue.codigo_postal}`);
    datos.append('imagenes', foto);

    try {
      await this.ServicioAuth.registrarUsuario(datos);
      this.mensajeExito.set('Cuenta creada correctamente. Te llevamos al inicio de sesión…');
      this.registroForm.reset();
      this.foto.set(null);
      setTimeout(() => this.router.navigate(['/login']), 2000);
    } catch (error) {
      this.mensajeError.set('No se ha podido crear la cuenta. Revisa los datos o prueba con otro email.');
    }
  }
}

