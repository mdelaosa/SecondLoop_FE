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
import { finalize } from 'rxjs';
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
import { ArticulosService } from '../../services/articulos.service';
import { Categoria, CategoriasService } from '../../services/categorias.service';

/**
 * PENDIENTE DE CONFIRMAR CON EL BACK (Patricia):
 * - nombre del campo de Multer para las fotos,
 * - número máximo de fotos,
 * - si fotos y artículo van en la misma llamada (lo que se asume aquí) o en dos.
 */
export const CAMPO_FOTOS = 'fotos';
export const MAX_FOTOS = 5;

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
  protected readonly fotosExistentes = computed<Foto[]>(() => this.articulo()?.fotos ?? []);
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

    const imagenes = archivos.filter((archivo) => archivo.type.startsWith('image/'));
    if (imagenes.length < archivos.length) {
      this.errorFotos.set('Solo se admiten imágenes.');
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
    const datos = this.construirFormData(estado);
    const peticion$ = articulo
      ? this.articulosService.editar(articulo.id, datos)
      : this.articulosService.crear(datos);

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

  private construirFormData(estado: EstadoGuardado): FormData {
    const valores = this.form.getRawValue();
    const datos = new FormData();
    datos.append('titulo', valores.titulo.trim());
    datos.append('descripcion', valores.descripcion.trim());
    datos.append('precio', String(valores.precio));
    datos.append('categoria_id', String(valores.categoria_id));
    datos.append('genero', valores.genero!);
    datos.append('talla', valores.talla!);
    datos.append('estado_conservacion', valores.estado_conservacion!);
    const marca = valores.marca.trim();
    if (marca) {
      datos.append('marca', marca);
    }
    // Solo BORRADOR o PUBLICADO: lo garantiza el tipo EstadoGuardado.
    datos.append('estado', estado);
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
