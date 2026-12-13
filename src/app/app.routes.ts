import { Routes } from '@angular/router';
import { Home } from './components/home/home';
import { authGuard } from './guards/auth.guard';
import { abrirFormularioArticulo } from './guards/abrir-formulario-articulo.guard';
import { moderatorGuard } from './guards/moderator.guard';
import { administratorGuard } from './guards/administrator.guard';
import { perfilPropioGuard } from './guards/perfil-propio.guard';

export const routes: Routes = [
  { path: '', component: Home },
  // No es una página: abre el modal "Vende una prenda" y redirige al perfil (enlaces antiguos).
  { path: 'articulos/nuevo', canActivate: [authGuard, abrirFormularioArticulo], children: [] },
  {
    path: 'articulos',
    loadComponent: () => import('./components/explore/explore').then((module) => module.Explore),
  },
  {
    path: 'articulo/:id',
    loadComponent: () =>
      import('./components/articulo-detalle/articulo-detalle').then(
        (module) => module.ArticuloDetalle,
      ),
  },
  {
    path: 'login',
    loadComponent: () => import('./components/login/login').then((module) => module.Login),
  },
  {
    path: 'registro',
    loadComponent: () => import('./components/registro/registro').then((module) => module.Registro),
  },
  {
    path: 'perfil',
    canActivate: [authGuard],
    loadComponent: () => import('./components/perfil/perfil').then((module) => module.Perfil),
    data: { propio: true },
  },
  {
    path: 'usuarios/:id',
    loadComponent: () => import('./components/perfil/perfil').then((module) => module.Perfil),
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
    loadComponent: () =>
      import('./components/moderacion/moderacion/moderacion').then(
        (module) => module.ModeracionShell,
      ),
    canActivate: [moderatorGuard],
    children: [
      {
        path: '',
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
    path: 'mensajes',
    loadComponent: () =>
      import('./components/mensajes/mensajes').then((module) => module.Mensajes),
    canActivate: [authGuard],
  },
  {
    path: 'mensajes/:id',
    loadComponent: () =>
      import('./components/conversacion/conversacion').then((module) => module.Conversacion),
    canActivate: [authGuard],
  },
];
