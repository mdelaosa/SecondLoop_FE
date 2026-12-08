import { Component, computed, input } from '@angular/core';
import { Articulo } from '../../../models/articulo';
import { ETIQUETA_CONSERVACION, ETIQUETA_GENERO, ETIQUETA_TALLA } from '../../../models/enums';
import { fechaRelativa } from '../../../utils/fecha-relativa';
import { ArticuloZona } from '../zona/articulo-zona';

@Component({
  selector: 'app-articulo-sobre',
  imports: [ArticuloZona],
  styleUrl: './articulo-sobre.scss',
  templateUrl: './articulo-sobre.html',
})
export class ArticuloSobre {
  readonly articulo = input.required<Articulo>();

  protected readonly detalles = computed(() => {
    const a = this.articulo();
    const filas = [
      { etiqueta: 'Categoría', valor: a.categoria_nombre },
      { etiqueta: 'Estado', valor: ETIQUETA_CONSERVACION[a.estado_conservacion] },
      { etiqueta: 'Talla', valor: ETIQUETA_TALLA[a.talla] },
      { etiqueta: 'Género', valor: ETIQUETA_GENERO[a.genero] },
    ];
    if (a.marca) {
      filas.push({ etiqueta: 'Marca', valor: a.marca });
    }
    filas.push({ etiqueta: 'Publicado', valor: fechaRelativa(a.publicado_en) });
    return filas;
  });
}
