import { Routes } from '@angular/router';
import { Conversacion } from './components/conversacion/conversacion';
import { Home } from './components/home/home';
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
import { abrirFormularioArticulo } from './guards/abrir-formulario-articulo.guard';
import { administratorGuard } from './guards/administrator.guard';
import { perfilPropioGuard } from './guards/perfil-propio.guard';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'articulo/:id', component: ArticuloDetalle },
  // No es una página: abre el modal "Vende una prenda" y redirige al perfil (enlaces antiguos).
  { path: 'articulos/nuevo', canActivate: [authGuard, abrirFormularioArticulo], children: [] },
  { path: 'login', component: Login },
  { path: 'registro', component: Registro },
  { path: 'perfil', component: Perfil, data: { propio: true } },
  {
    path: 'usuarios/:id',
    component: Perfil,
    canActivate: [perfilPropioGuard],
    data: { propio: false },
  },
  {
    path: 'administracion',
    canActivate: [administratorGuard],
    loadComponent: () =>
      import('./components/administracion/administracion/administracion').then(
        (module) => module.Administracion,
      ),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./components/administracion/resumen/administracion-resumen').then(
            (module) => module.AdministracionResumen,
          ),
      },
      {
        path: 'usuarios',
        loadComponent: () =>
          import('./components/administracion/usuarios/administracion-usuarios').then(
            (module) => module.AdministracionUsuarios,
          ),
      },
      {
        path: 'categorias',
        loadComponent: () =>
          import('./components/administracion/categorias/administracion-categorias').then(
            (module) => module.AdministracionCategorias,
          ),
      },
      {
        path: 'reportes',
        loadComponent: () =>
          import('./components/moderacion/moderacion-reportes/moderacion-reportes').then(
            (module) => module.ModeracionReportes,
          ),
      },
      {
        path: 'historial',
        loadComponent: () =>
          import('./components/moderacion/moderacion-historial/moderacion-historial').then(
            (module) => module.ModeracionHistorial,
          ),
      },
    ],
  },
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
