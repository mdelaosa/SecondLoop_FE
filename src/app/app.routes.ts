import { Routes } from '@angular/router';
import { Home } from './components/home/home';
import { ArticuloDetalle } from './components/articulo-detalle/articulo-detalle';
import { Login } from './components/login/login';
import { Registro } from './components/registro/registro';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'articulo/:id', component: ArticuloDetalle },
  { path: 'login', component: Login },
  { path: 'registro', component: Registro }
];

