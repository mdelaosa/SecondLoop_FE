import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AdministrationPageHeader } from '../page-header/page-header';
import { AdministrationApiService } from '../../../services/administration-api.service';

interface CategoryView {
  id: number;
  name: string;
  articleCountLabel: string;
  color: string;
}

const CATEGORY_COLORS = ['#e0eee6', '#f2e7d4', '#e8e1ef', '#e9e6df', '#dde8eb', '#eee2dc'];

@Component({
  selector: 'app-administracion-categorias',
  imports: [AdministrationPageHeader],
  templateUrl: './administracion-categorias.html',
  styleUrl: './administracion-categorias.scss',
})
export class AdministracionCategorias {
  private readonly api = inject(AdministrationApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly categoryRows = signal<{ id: number; nombre: string }[]>([]);
  private readonly articleCounts = signal<Map<number, number> | null>(null);

  readonly categoriesLoading = signal(true);
  readonly categoriesError = signal<string | null>(null);
  readonly articlesLoading = signal(true);
  readonly articlesError = signal<string | null>(null);
  readonly categoryCreateOpen = signal(false);
  readonly categoryName = signal('');
  readonly categorySaving = signal(false);
  readonly categoryCreateError = signal<string | null>(null);
  readonly categoryCreateSuccess = signal<string | null>(null);
  readonly editingCategoryId = signal<number | null>(null);
  readonly editingCategoryName = signal('');
  readonly deletingCategoryId = signal<number | null>(null);
  readonly categoryActionSaving = signal(false);
  readonly categoryActionError = signal<string | null>(null);
  readonly categories = computed<CategoryView[]>(() => {
    const counts = this.articleCounts();

    return this.categoryRows().map((category, index) => {
      const count = counts?.get(category.id);
      const articleCount = count ?? 0;

      return {
        id: category.id,
        name: category.nombre,
        articleCountLabel:
          counts === null
            ? this.articlesLoading()
              ? 'Cargando recuento...'
              : 'Recuento no disponible'
            : `${new Intl.NumberFormat('es-ES').format(articleCount)} ${
                articleCount === 1 ? 'artículo publicado' : 'artículos publicados'
              }`,
        color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
      };
    });
  });

  ngOnInit(): void {
    this.api
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (categories) => {
          this.categoryRows.set(categories);
          this.categoriesLoading.set(false);
        },
        error: () => {
          this.categoriesError.set('No se pudieron cargar las categorías.');
          this.categoriesLoading.set(false);
        },
      });

    this.api
      .getPublishedArticles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (articles) => {
          const counts = new Map<number, number>();
          for (const article of articles) {
            counts.set(article.categoria_id, (counts.get(article.categoria_id) ?? 0) + 1);
          }
          this.articleCounts.set(counts);
          this.articlesLoading.set(false);
        },
        error: () => {
          this.articlesError.set('No se pudo cargar el recuento de artículos publicados.');
          this.articlesLoading.set(false);
        },
      });
  }

  openCategoryForm(): void {
    this.categoryName.set('');
    this.categoryCreateError.set(null);
    this.categoryCreateSuccess.set(null);
    this.categoryCreateOpen.set(true);
  }

  closeCategoryForm(): void {
    if (this.categorySaving()) {
      return;
    }

    this.categoryCreateOpen.set(false);
    this.categoryCreateError.set(null);
  }

  updateCategoryName(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.categoryName.set(event.target.value);
    }
  }

  createCategory(event: SubmitEvent): void {
    event.preventDefault();
    const nombre = this.categoryName().trim();
    if (!nombre || this.categorySaving()) {
      return;
    }

    this.categorySaving.set(true);
    this.categoryCreateError.set(null);
    this.categoryCreateSuccess.set(null);

    this.api
      .createCategory(nombre)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (category) => {
          this.categoryRows.update((categories) =>
            [...categories, category].sort((left, right) =>
              left.nombre.localeCompare(right.nombre),
            ),
          );
          this.articleCounts.update((counts) => {
            if (counts === null) {
              return null;
            }
            return new Map(counts).set(category.id, 0);
          });
          this.categoryName.set('');
          this.categoryCreateOpen.set(false);
          this.categoryCreateSuccess.set(`Se creó la categoría «${category.nombre}».`);
          this.categorySaving.set(false);
        },
        error: (error: unknown) => {
          this.categoryCreateError.set(this.getCategoryErrorMessage(error));
          this.categorySaving.set(false);
        },
      });
  }

  startCategoryEdit(category: CategoryView): void {
    if (this.categoryActionSaving()) {
      return;
    }

    this.clearCategoryMessages();
    this.deletingCategoryId.set(null);
    this.editingCategoryName.set(category.name);
    this.editingCategoryId.set(category.id);
  }

  updateEditingCategoryName(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.editingCategoryName.set(event.target.value);
    }
  }

  saveCategoryEdit(event: SubmitEvent, category: CategoryView): void {
    event.preventDefault();
    const nombre = this.editingCategoryName().trim();
    if (!nombre || this.categoryActionSaving()) {
      return;
    }
    if (nombre === category.name) {
      this.editingCategoryId.set(null);
      return;
    }

    this.categoryActionSaving.set(true);
    this.clearCategoryMessages();

    this.api
      .updateCategory(category.id, nombre)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.categoryRows.update((categories) =>
            categories
              .map((row) => (row.id === updated.id ? updated : row))
              .sort((left, right) => left.nombre.localeCompare(right.nombre)),
          );
          this.editingCategoryId.set(null);
          this.categoryCreateSuccess.set(
            `La categoría «${category.name}» ahora se llama «${updated.nombre}».`,
          );
          this.categoryActionSaving.set(false);
        },
        error: (error: unknown) => {
          this.categoryActionError.set(this.getCategoryErrorMessage(error, 'renombrar'));
          this.categoryActionSaving.set(false);
        },
      });
  }

  askCategoryDelete(category: CategoryView): void {
    if (this.categoryActionSaving()) {
      return;
    }

    this.clearCategoryMessages();
    this.editingCategoryId.set(null);
    this.deletingCategoryId.set(category.id);
  }

  cancelCategoryAction(): void {
    if (this.categoryActionSaving()) {
      return;
    }

    this.editingCategoryId.set(null);
    this.deletingCategoryId.set(null);
    this.categoryActionError.set(null);
  }

  confirmCategoryDelete(category: CategoryView): void {
    if (this.categoryActionSaving()) {
      return;
    }

    this.categoryActionSaving.set(true);
    this.clearCategoryMessages();

    this.api
      .deleteCategory(category.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.categoryRows.update((categories) =>
            categories.filter((row) => row.id !== category.id),
          );
          this.deletingCategoryId.set(null);
          this.categoryCreateSuccess.set(`Se eliminó la categoría «${category.name}».`);
          this.categoryActionSaving.set(false);
        },
        error: (error: unknown) => {
          this.deletingCategoryId.set(null);
          this.categoryActionError.set(this.getCategoryErrorMessage(error, 'eliminar'));
          this.categoryActionSaving.set(false);
        },
      });
  }

  private clearCategoryMessages(): void {
    this.categoryActionError.set(null);
    this.categoryCreateSuccess.set(null);
  }

  private getCategoryErrorMessage(
    error: unknown,
    action: 'crear' | 'renombrar' | 'eliminar' = 'crear',
  ): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        return `Inicia sesión para ${action} una categoría.`;
      }
      if (error.status === 403) {
        return `Solo un administrador puede ${action} categorías.`;
      }
      const message = error.error?.message;
      if (typeof message === 'string') {
        return message;
      }
    }
    return `No se pudo ${action} la categoría. Inténtalo de nuevo más tarde.`;
  }
}
