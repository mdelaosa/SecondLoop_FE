import { Component } from '@angular/core';

@Component({
  selector: 'app-admin-resumen',
  imports: [],
  templateUrl: './admin-resumen.html',
  styleUrl: './admin-resumen.scss'
})
export class AdminResumen {
  nombreAdmin = 'Álex';

  tarjetas = [
    { titulo: 'Artículos publicados', valor: '18.429', detalle: '+3,4 % este mes' },
    { titulo: 'Usuarios activos', valor: '8.742', detalle: '+1,9 % este mes' },
    { titulo: 'Reportes gestionados', valor: '1.284', detalle: '96 % resueltos' },
    { titulo: 'Artículos vendidos', valor: '7.196', detalle: '+5,1 % este mes' }
  ];

  actividad = [
    { mes: 'Jun', publicados: 45, vendidos: 30 },
    { mes: 'Jul', publicados: 60, vendidos: 40 },
    { mes: 'Ago', publicados: 55, vendidos: 35 },
    { mes: 'Sep', publicados: 75, vendidos: 50 },
    { mes: 'Oct', publicados: 80, vendidos: 55 },
    { mes: 'Nov', publicados: 95, vendidos: 70 }
  ];

  saludComunidad = '96,2 %';
}
