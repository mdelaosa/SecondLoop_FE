import { Routes } from '@angular/router';
import { Home } from './components/home/home';
import { Explore } from './components/explore/explore';
import { ArticuloDetalle } from './components/articulo-detalle/articulo-detalle';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'articulos', component: Explore },
  { path: 'articulo/:id', component: ArticuloDetalle },
];
