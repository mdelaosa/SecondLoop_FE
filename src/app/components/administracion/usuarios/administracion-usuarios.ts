import { Component } from '@angular/core';
import { AdministrationPageHeader } from '../page-header/page-header';

@Component({
  selector: 'app-administracion-usuarios',
  imports: [AdministrationPageHeader],
  templateUrl: './administracion-usuarios.html',
  styleUrl: './administracion-usuarios.scss',
})
export class AdministracionUsuarios {
  readonly unavailableMessage =
    'El backend actual no ofrece un endpoint para listar todos los usuarios. No se muestran datos de ejemplo.';
}
