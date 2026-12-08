import { Routes } from '@angular/router';
import { Conversacion } from './components/conversacion/conversacion';
import { Home } from './components/home/home';
import { Explore } from './components/explore/explore';
import { ArticuloDetalle } from './components/articulo-detalle/articulo-detalle';
import { Login } from './components/login/login';
import { Registro } from './components/registro/registro';
import { Perfil } from './components/perfil/perfil';
import { ModeracionShell } from './components/moderacion/moderacion/moderacion';
import { ModeracionReportes } from './components/moderacion/moderacion-reportes/moderacion-reportes';
import { ModeracionHistorial } from './components/moderacion/moderacion-historial/moderacion-historial';
import { moderatorGuard } from './guards/moderator.guard';
import { Mensajes } from './components/mensajes/mensajes';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'articulos', component: Explore },
  { path: 'articulo/:id', component: ArticuloDetalle },
  { path: 'login', component: Login },
  { path: 'registro', component: Registro },
  { path: 'perfil', component: Perfil, data: { propio: true } },
  { path: 'usuarios/:id', component: Perfil, data: { propio: false } },
  {
    path: 'moderacion',
    component: ModeracionShell,
    canActivate: [moderatorGuard],
    children: [
      { path: '', component: ModeracionReportes },
      { path: 'historial', component: ModeracionHistorial },
    ],
  },
  { path: 'mensajes', component: Mensajes, canActivate: [authGuard] },
  { path: 'mensajes/:id', component: Conversacion, canActivate: [authGuard] },
];
