import { Routes } from '@angular/router';
import { Home } from './components/home/home';
import { Perfil } from './components/perfil/perfil';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'perfil', component: Perfil, data: { propio: true } },
  { path: 'usuarios/:id', component: Perfil, data: { propio: false } },
];
