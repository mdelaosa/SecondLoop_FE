import { Component } from '@angular/core';

interface Categoria {
  id: number;
  nombre: string;
  articulos: number;
}

@Component({
  selector: 'app-admin-categorias',
  imports: [],
  templateUrl: './admin-categorias.html',
  styleUrl: './admin-categorias.scss'
})
export class AdminCategorias {
  nuevaCategoria = '';

  categorias: Categoria[] = [
    { id: 1, nombre: 'Camisetas', articulos: 412 },
    { id: 2, nombre: 'Pantalones', articulos: 356 },
    { id: 3, nombre: 'Zapatos', articulos: 289 },
    { id: 4, nombre: 'Chaquetas', articulos: 241 },
    { id: 5, nombre: 'Sudaderas', articulos: 198 },
    { id: 6, nombre: 'Accesorios', articulos: 175 },
    { id: 7, nombre: 'Vestidos', articulos: 163 },
    { id: 8, nombre: 'Deporte', articulos: 120 },
    { id: 9, nombre: 'Formal', articulos: 87 },
    { id: 10, nombre: 'Vintage', articulos: 64 }
  ];

  escribir(evento: Event) {
    this.nuevaCategoria = (evento.target as HTMLInputElement).value;
  }

  anadir() {
    const nombre = this.nuevaCategoria.trim();
    const yaExiste = this.categorias.some(categoria => categoria.nombre.toLowerCase() === nombre.toLowerCase());
    if (!nombre || yaExiste) {
      return;
    }
    const nuevoId = Math.max(...this.categorias.map(categoria => categoria.id)) + 1;
    this.categorias.push({ id: nuevoId, nombre, articulos: 0 });
    this.nuevaCategoria = '';
  }

  eliminar(categoria: Categoria) {
    this.categorias = this.categorias.filter(otra => otra.id !== categoria.id);
  }
}
