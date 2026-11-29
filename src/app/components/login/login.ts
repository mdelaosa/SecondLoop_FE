import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ServiceAuth } from '../../services/service-auth';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login {
  ServicioAuth = inject(ServiceAuth);
  router = inject(Router);

  mensajeError = '';

  loginForm = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8)] })
  });

  async onSubmit(event: Event) {
    event.preventDefault();
    this.mensajeError = '';
    const formValue = this.loginForm.getRawValue();

    try {
      const response = await this.ServicioAuth.loginUsuario(formValue.email, formValue.password);
      localStorage.setItem('token', (response as { token: string }).token);
      this.router.navigate(['/']);
    } catch (error) {
      this.mensajeError = 'Email o contraseña incorrectos';
    }
  }
}



