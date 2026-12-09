import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Observable, concat, finalize, last, switchMap } from 'rxjs';
import { EstadoGuardado, puedeEditar } from '../../models/acciones-articulo';
import { Articulo, Foto } from '../../models/articulo';
import {
  ETIQUETA_CONSERVACION,
  ETIQUETA_GENERO,
  ETIQUETA_TALLA,
  EstadoConservacion,
  Genero,
  Talla,
} from '../../models/enums';
import { ArticulosApiService } from '../../services/articulos-api.service';
import { ArticulosService, DatosArticulo } from '../../services/articulos.service';
import { Categoria, CategoriasService } from '../../services/categorias.service';

/**
 * Contrato del back (SecondLoop_BE, develop):
 * - Crear: POST /articulos en multipart; datos y fotos en la misma llamada.
 * - Editar: PUT /articulos/:id solo en JSON; las fotos van aparte con
 *   POST /articulos/:id/fotos y DELETE /articulos/:id/fotos/:idFoto.
 * - Multer: campo `imagenes`, JPG/PNG/WEBP, 5 MB por archivo.
 * El back no limita el número de fotos: MAX_FOTOS es decisión del front (pendiente de confirmar).
 */
export const CAMPO_FOTOS = 'imagenes';
export const MAX_FOTOS = 5;
export const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/webp'];
const TAMANO_MAX_FOTO = 5 * 1024 * 1024;

const TALLAS = Object.keys(ETIQUETA_TALLA) as Talla[];
const GENEROS = Object.keys(ETIQUETA_GENERO) as Genero[];
const CONSERVACIONES = Object.keys(ETIQUETA_CONSERVACION) as EstadoConservacion[];

function mayorQueCero(control: AbstractControl<number | null>): ValidationErrors | null {
  const valor = control.value;
  return valor === null || Number(valor) > 0 ? null : { mayorQueCero: true };
}

interface FotoNueva {
  archivo: File;
  url: string;
}

/**
 * Modal "Vende una prenda" (Figma 27:1132).
 * Sin `articulo` crea (POST); con `articulo` edita (PUT).
 */
@Component({
  selector: 'app-articulo-form',
  imports: [ReactiveFormsModule],
  templateUrl: './articulo-form.html',
  styleUrl: './articulo-form.scss',
  host: { '(document:keydown.escape)': 'solicitarCierre()' },
})
export class ArticuloForm implements OnInit {
  private readonly articulosService = inject(ArticulosService);
  private readonly articulosApi = inject(ArticulosApiService);
  private readonly categoriasService = inject(CategoriasService);
  private readonly destroyRef = inject(DestroyRef);

  readonly articulo = input<Articulo>();

  readonly cerrar = output<void>();
  /** Artículo tal como lo devuelve el back tras el POST o el PUT. */
  readonly guardado = output<Articulo>();

  protected readonly maxFotos = MAX_FOTOS;
  protected readonly tallas = TALLAS;
  protected readonly generos = GENEROS;
  protected readonly conservaciones = CONSERVACIONES;
  protected readonly etiquetaTalla = ETIQUETA_TALLA;
  protected readonly etiquetaGenero = ETIQUETA_GENERO;
  protected readonly etiquetaConservacion = ETIQUETA_CONSERVACION;

  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly errorCategorias = signal(false);
  protected readonly fotosNuevas = signal<FotoNueva[]>([]);
  protected readonly errorFotos = signal<string | null>(null);
  protected readonly enviando = signal<EstadoGuardado | null>(null);
  protected readonly error = signal<string | null>(null);

  protected readonly esEdicion = computed(() => !!this.articulo());
  protected readonly bloqueado = computed(() => {
    const articulo = this.articulo();
    return !!articulo && !puedeEditar(articulo.estado);
  });
  /** Fotos ya guardadas que el usuario ha quitado; se borran al guardar. */
  protected readonly fotosQuitadas = signal<number[]>([]);
  protected readonly fotosExistentes = computed<Foto[]>(() =>
    (this.articulo()?.fotos ?? []).filter((foto) => !this.fotosQuitadas().includes(foto.id)),
  );
  protected readonly totalFotos = computed(
    () => this.fotosExistentes().length + this.fotosNuevas().length,
  );

  protected readonly form = new FormGroup({
    titulo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    descripcion: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(1000)],
    }),
    precio: new FormControl<number | null>(null, [Validators.required, mayorQueCero]),
    categoria_id: new FormControl<number | null>(null, Validators.required),
    genero: new FormControl<Genero | null>(null, Validators.required),
    talla: new FormControl<Talla | null>(null, Validators.required),
    estado_conservacion: new FormControl<EstadoConservacion | null>(null, Validators.required),
    marca: new FormControl('', { nonNullable: true, validators: Validators.maxLength(100) }),
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.fotosNuevas().forEach((f) => URL.revokeObjectURL(f.url)));
  }

  ngOnInit(): void {
    const articulo = this.articulo();
    if (articulo) {
      this.form.setValue({
        titulo: articulo.titulo,
        descripcion: articulo.descripcion,
        precio: Number(articulo.precio),
        categoria_id: articulo.categoria_id,
        genero: articulo.genero,
        talla: articulo.talla,
        estado_conservacion: articulo.estado_conservacion,
        marca: articulo.marca ?? '',
      });
    }
    if (this.bloqueado()) {
      this.form.disable();
    }

    this.categoriasService
      .listar()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (categorias) => this.categorias.set(categorias),
        error: () => this.errorCategorias.set(true),
      });
  }

  protected invalido(campo: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[campo];
    return control.invalid && control.touched;
  }

  protected anadirFotos(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivos = [...(input.files ?? [])];
    input.value = '';
    this.errorFotos.set(null);

    const imagenes = archivos.filter(
      (archivo) => TIPOS_FOTO.includes(archivo.type) && archivo.size <= TAMANO_MAX_FOTO,
    );
    if (imagenes.length < archivos.length) {
      this.errorFotos.set('Solo se admiten imágenes JPG, PNG o WEBP de hasta 5 MB.');
    }

    const hueco = MAX_FOTOS - this.totalFotos();
    if (imagenes.length > hueco) {
      this.errorFotos.set(`Puedes subir como máximo ${MAX_FOTOS} fotos.`);
    }

    const nuevas = imagenes
      .slice(0, Math.max(hueco, 0))
      .map((archivo) => ({ archivo, url: URL.createObjectURL(archivo) }));
    this.fotosNuevas.update((lista) => [...lista, ...nuevas]);
  }

  protected quitarFoto(foto: FotoNueva): void {
    URL.revokeObjectURL(foto.url);
    this.fotosNuevas.update((lista) => lista.filter((f) => f !== foto));
    this.errorFotos.set(null);
  }

  protected quitarFotoExistente(foto: Foto): void {
    this.fotosQuitadas.update((ids) => [...ids, foto.id]);
    this.errorFotos.set(null);
  }

  protected solicitarCierre(): void {
    if (!this.enviando()) {
      this.cerrar.emit();
    }
  }

  protected clicFondo(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.solicitarCierre();
    }
  }

  protected guardar(estado: EstadoGuardado): void {
    if (this.enviando() || this.bloqueado()) {
      return;
    }
    this.error.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (estado === 'PUBLICADO' && this.totalFotos() === 0) {
      this.errorFotos.set('Añade al menos una foto para publicar.');
      return;
    }

    const articulo = this.articulo();
    const peticion$ = articulo
      ? this.editar(articulo.id, estado)
      : this.articulosService.crear(this.construirFormData(estado));

    this.enviando.set(estado);
    peticion$
      .pipe(
        finalize(() => this.enviando.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => this.guardado.emit(respuesta),
        error: (error) => this.mostrarError(error),
      });
  }

  /** PUT con los datos, luego borra y sube fotos, y devuelve el artículo ya actualizado. */
  private editar(id: number, estado: EstadoGuardado): Observable<Articulo> {
    const pasos: Observable<unknown>[] = [
      this.articulosService.editar(id, this.datosArticulo(estado)),
      ...this.fotosQuitadas().map((idFoto) => this.articulosService.eliminarFoto(id, idFoto)),
    ];
    if (this.fotosNuevas().length > 0) {
      pasos.push(this.articulosService.anadirFotos(id, this.fotosFormData()));
    }
    // En orden: si falla un paso, no se siguen tocando las fotos.
    return concat(...pasos).pipe(
      last(),
      switchMap(() => this.articulosApi.obtenerPorId(id)),
    );
  }

  private datosArticulo(estado: EstadoGuardado): DatosArticulo {
    const valores = this.form.getRawValue();
    return {
      titulo: valores.titulo.trim(),
      descripcion: valores.descripcion.trim(),
      precio: Number(valores.precio),
      categoria_id: valores.categoria_id!,
      genero: valores.genero!,
      talla: valores.talla!,
      estado_conservacion: valores.estado_conservacion!,
      marca: valores.marca.trim() || null,
      // Solo BORRADOR o PUBLICADO: lo garantiza el tipo EstadoGuardado.
      estado,
    };
  }

  /** Crear: datos y fotos en la misma llamada multipart. */
  private construirFormData(estado: EstadoGuardado): FormData {
    const datos = this.fotosFormData();
    for (const [campo, valor] of Object.entries(this.datosArticulo(estado))) {
      if (valor !== null) {
        datos.append(campo, String(valor));
      }
    }
    return datos;
  }

  private fotosFormData(): FormData {
    const datos = new FormData();
    for (const foto of this.fotosNuevas()) {
      datos.append(CAMPO_FOTOS, foto.archivo, foto.archivo.name);
    }
    return datos;
  }

  private mostrarError(error: unknown): void {
    let mensaje: string | null = null;
    if (error instanceof HttpErrorResponse) {
      mensaje =
        error.status === 0
          ? 'No se ha podido conectar con el servidor.'
          : typeof error.error?.message === 'string'
            ? error.error.message
            : null;
    }
    this.error.set(mensaje ?? 'No se ha podido guardar el artículo. Inténtalo de nuevo.');
  }
}
