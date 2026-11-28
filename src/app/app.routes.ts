import { Routes } from '@angular/router';
import { Home } from './components/home/home';
import { ArticuloDetalle } from './components/articulo-detalle/articulo-detalle';
import { Perfil } from './components/perfil/perfil';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'articulo/:id', component: ArticuloDetalle },
  { path: 'perfil', component: Perfil, data: { propio: true } },
  { path: 'usuarios/:id', component: Perfil, data: { propio: false } },
];
