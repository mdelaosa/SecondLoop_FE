import { Routes } from '@angular/router';
import { Home } from './components/home/home';
import { ArticuloDetalle } from './components/articulo-detalle/articulo-detalle';
import { Admin } from './components/admin/admin/admin';
import { AdminResumen } from './components/admin/admin-resumen/admin-resumen';
import { AdminUsuarios } from './components/admin/admin-usuarios/admin-usuarios';
import { AdminCategorias } from './components/admin/admin-categorias/admin-categorias';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'articulo/:id', component: ArticuloDetalle },
  {
    path: 'administracion',
    component: Admin,
    children: [
      { path: '', component: AdminResumen },
      { path: 'usuarios', component: AdminUsuarios },
      { path: 'categorias', component: AdminCategorias }
    ]
  }
];
