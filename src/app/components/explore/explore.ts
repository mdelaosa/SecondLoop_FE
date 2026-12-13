import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import type { ArticuloResumen } from '../../models/articulo';
import { ETIQUETA_CONSERVACION, ETIQUETA_GENERO, ETIQUETA_TALLA } from '../../models/enums';
import { AuthService } from '../../services/auth.service';
import { ArticuloService } from '../../services/articulo.service';
import { ExploreScrollService } from './explore-scroll.service';

type Gender = (typeof ETIQUETA_GENERO)[keyof typeof ETIQUETA_GENERO];
type FilterName = 'gender' | 'category' | 'size' | 'condition' | 'location';

interface Product {
  id: number;
  sellerId: number;
  brand: string;
  name: string;
  size: string;
  gender: Gender;
  category: string;
  categoryId: number;
  price: number;
  condition: string;
  description: string;
  location: string;
  imageUrl: string | null;
}

@Component({
  imports: [RouterLink],
  selector: 'app-explore',
  templateUrl: './explore.html',
  styleUrl: './explore.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Explore implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  private readonly articuloService = inject(ArticuloService);
  private readonly exploreScrollService = inject(ExploreScrollService);
  private readonly route = inject(ActivatedRoute);
  private routeCategoryId: number | null = null;

  readonly products = signal<Product[]>([]);
  readonly availableProducts = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly pageSize = 12;
  readonly currentPage = signal(1);

  readonly sizes = computed(() => {
    const order = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Única'];
    return [...new Set(this.availableProducts().map((product) => product.size))].sort((a, b) => {
      const aIndex = order.indexOf(a);
      const bIndex = order.indexOf(b);
      return (aIndex < 0 ? order.length : aIndex) - (bIndex < 0 ? order.length : bIndex);
    });
  });
  readonly genders = computed(() => {
    const order: Gender[] = ['Mujer', 'Hombre', 'Unisex'];
    return order
      .filter((gender) => this.availableProducts().some((product) => product.gender === gender))
      .map((gender) => ({ value: gender, label: gender }));
  });
  readonly categoryGroups = computed(() => {
    const categories = [
      ...new Set(this.availableProducts().map((product) => product.category)),
    ].sort((a, b) => a.localeCompare(b, 'es'));
    return categories.length ? [{ label: 'Categorías', categories }] : [];
  });
  readonly conditions = computed(() => {
    const order = ['Nuevo', 'Como nuevo', 'Buen estado', 'Aceptable'];
    return order.filter((condition) =>
      this.availableProducts().some((product) => product.condition === condition),
    );
  });
  readonly selectedMaxPrice = signal<number | null>(null);
  readonly priceBounds = computed(() => {
    const prices = this.availableProducts()
      .map((product) => product.price)
      .filter((price) => Number.isFinite(price));
    return prices.length
      ? {
          minimum: Math.floor(Math.min(...prices)),
          maximum: Math.ceil(Math.max(...prices)),
        }
      : { minimum: 0, maximum: 0 };
  });
  readonly selectedMinPrice = signal<number | null>(null);
  readonly priceSliderMin = computed(
    () => this.selectedMinPrice() ?? this.priceBounds().minimum,
  );
  readonly priceSliderMax = computed(
    () => this.selectedMaxPrice() ?? this.priceBounds().maximum,
  );
  readonly priceRangeStart = computed(() => {
    const { minimum, maximum } = this.priceBounds();
    return maximum === minimum
      ? 0
      : ((this.priceSliderMin() - minimum) / (maximum - minimum)) * 100;
  });
  readonly priceRangeEnd = computed(() => {
    const { minimum, maximum } = this.priceBounds();
    return maximum === minimum
      ? 100
      : ((this.priceSliderMax() - minimum) / (maximum - minimum)) * 100;
  });
  readonly selectedPriceLabel = computed(() => {
    return `Precio: ${this.formatPrice(this.priceSliderMin())} € - ${this.formatPrice(this.priceSliderMax())} €`;
  });
  readonly locations = computed(() =>
    [...new Set(this.availableProducts().map((product) => product.location).filter(Boolean))].sort(
      (a, b) => a.localeCompare(b, 'es'),
    ),
  );

  readonly searchTerm = signal('');
  readonly filtersOpen = signal(false);
  readonly openDropdown = signal<FilterName | null>(null);
  readonly dropdownOpensUp = signal(false);
  readonly dropdownMaxHeight = signal('min(240px, 40vh)');
  readonly selectedSize = signal('');
  readonly selectedGender = signal('');
  readonly selectedCategory = signal('');
  readonly selectedCondition = signal('');
  readonly selectedLocation = signal('');
  readonly favoriteIds = signal<Set<number>>(new Set());
  readonly favoriteError = signal<string | null>(null);
  readonly favoriteDataReady = signal(false);
  readonly pendingFavoriteIds = signal<Set<number>>(new Set());
  private favoriteUserIdLoaded: number | null = null;
  private readonly syncFavorites = effect(() => {
    const userId = this.auth.usuarioId();
    const canLoadFavorites =
      this.auth.estaAutenticado() && this.auth.rol() === 'USUARIO' && userId !== null;

    if (!canLoadFavorites) {
      this.favoriteIds.set(new Set());
      this.favoriteDataReady.set(false);
      this.favoriteUserIdLoaded = null;
      return;
    }

    if (this.favoriteUserIdLoaded === userId) return;

    this.favoriteUserIdLoaded = userId;
    this.favoriteDataReady.set(false);
    this.favoriteError.set(null);
    this.articuloService
      .getFavoritos()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (favorites) => {
          if (this.auth.usuarioId() !== userId) return;
          this.favoriteIds.set(new Set(favorites.map((article) => article.id)));
          this.favoriteDataReady.set(true);
        },
        error: () => {
          if (this.auth.usuarioId() !== userId) return;
          this.favoriteError.set('No se pudieron cargar tus favoritos.');
        },
      });
  });

  ngOnInit(): void {
    const categoryIdParam = this.route.snapshot.queryParamMap.get('categoria_id');
    const categoryId = Number(categoryIdParam);
    if (categoryIdParam && Number.isSafeInteger(categoryId) && categoryId > 0) {
      this.routeCategoryId = categoryId;
    }

    this.articuloService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (articles) => {
          const products = articles.map((article) => this.toProduct(article));
          this.availableProducts.set(products);
          if (this.routeCategoryId !== null) {
            const routeCategory = products.find(
              (product) => product.categoryId === this.routeCategoryId,
            );
            this.selectedCategory.set(routeCategory?.category ?? '');
          }

          this.products.set(products);
          this.loading.set(false);
          const page = this.exploreScrollService.restorePosition();
          if (page !== null) this.goToPage(page);
        },
        error: () => {
          this.loadError.set(
            'No se pudieron cargar los artículos. Comprueba que el backend esté en marcha.',
          );
          this.loading.set(false);
        },
      });
  }

  readonly filteredProducts = computed(() => {
    const term = this.searchTerm().trim().toLocaleLowerCase('es');
    const size = this.selectedSize();
    const gender = this.selectedGender();
    const category = this.selectedCategory();
    const condition = this.selectedCondition();
    const minimumPrice = this.priceSliderMin();
    const maximumPrice = this.priceSliderMax();
    const location = this.selectedLocation();

    return this.products().filter((product) => {
      const searchableText =
        `${product.brand} ${product.name} ${product.category} ${product.description}`.toLocaleLowerCase('es');

      return (
        (!term || searchableText.includes(term)) &&
        (!size || product.size === size) &&
        (!gender || product.gender === gender) &&
        (!category || product.category === category) &&
        (!condition || product.condition === condition) &&
        product.price >= minimumPrice &&
        product.price <= maximumPrice &&
        (!location || product.location === location)
      );
    });
  });
  readonly hasActiveFilters = computed(
    () =>
      !!(
        this.selectedSize() ||
        this.selectedGender() ||
        this.selectedCategory() ||
        this.selectedCondition() ||
        this.selectedMinPrice() !== null ||
        this.selectedMaxPrice() !== null ||
        this.selectedLocation()
      ),
  );
  readonly resultSummary = computed(() =>
    this.hasActiveFilters() || this.searchTerm().trim()
      ? `Mostrando ${this.filteredProducts().length} artículos`
      : 'Mostrando todos los artículos',
  );
  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredProducts().length / this.pageSize)),
  );
  readonly paginatedProducts = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredProducts().slice(start, start + this.pageSize);
  });

  onSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
    this.currentPage.set(1);
  }

  rememberScrollPosition(event: MouseEvent): void {
    if (
      event.button !== 0 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return;
    }

    this.exploreScrollService.rememberPosition(this.currentPage());
  }

  toggleFilters(): void {
    this.filtersOpen.update((open) => !open);
    this.openDropdown.set(null);
  }

  isDropdownOpen(filter: FilterName): boolean {
    return this.openDropdown() === filter;
  }

  toggleDropdown(filter: FilterName, event: MouseEvent): void {
    if (this.openDropdown() === filter) {
      this.openDropdown.set(null);
      return;
    }

    this.openDropdown.set(filter);
    this.setDropdownPosition(event.currentTarget as HTMLElement);
  }

  selectFilter(filter: FilterName, value: string): void {
    switch (filter) {
      case 'size':
        this.selectedSize.set(value);
        break;
      case 'gender':
        this.selectedGender.set(value);
        break;
      case 'category':
        this.selectedCategory.set(value);
        if (!value) this.routeCategoryId = null;
        break;
      case 'condition':
        this.selectedCondition.set(value);
        break;
      case 'location':
        this.selectedLocation.set(value);
        break;
    }

    this.openDropdown.set(null);
    this.currentPage.set(1);
  }

  onMinPriceChange(event: Event): void {
    const slider = event.target as HTMLInputElement;
    const selectedPrice = Math.min(Number(slider.value), this.priceSliderMax());
    slider.value = String(selectedPrice);
    this.selectedMinPrice.set(
      selectedPrice <= this.priceBounds().minimum ? null : selectedPrice,
    );
    this.currentPage.set(1);
  }

  onMaxPriceChange(event: Event): void {
    const slider = event.target as HTMLInputElement;
    const selectedPrice = Math.max(Number(slider.value), this.priceSliderMin());
    slider.value = String(selectedPrice);
    this.selectedMaxPrice.set(
      selectedPrice >= this.priceBounds().maximum ? null : selectedPrice,
    );
    this.currentPage.set(1);
  }

  goToPage(page: number): void {
    if (Number.isInteger(page) && page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  previousPage(): void {
    this.goToPage(this.currentPage() - 1);
  }

  nextPage(): void {
    this.goToPage(this.currentPage() + 1);
  }

  formatPrice(price: number): string {
    return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(price);
  }

  onDropdownKeydown(event: KeyboardEvent, filter: FilterName): void {
    const dropdown = event.currentTarget as HTMLElement;
    const options = Array.from(dropdown.querySelectorAll<HTMLButtonElement>('[role="option"]'));

    if (event.key === 'Escape') {
      event.preventDefault();
      this.openDropdown.set(null);
      dropdown.querySelector<HTMLButtonElement>('.filter-select')?.focus();
      return;
    }

    if (event.key === 'Tab') {
      this.openDropdown.set(null);
      return;
    }

    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      return;
    }

    event.preventDefault();

    if (this.openDropdown() !== filter) {
      this.openDropdown.set(filter);
      this.setDropdownPosition(dropdown.querySelector<HTMLButtonElement>('.filter-select'));
      const selectedIndex = Math.max(
        options.findIndex((option) => option.getAttribute('aria-selected') === 'true'),
        0,
      );
      queueMicrotask(() => this.focusDropdownOption(dropdown, selectedIndex));
      return;
    }

    const activeIndex = options.indexOf(document.activeElement as HTMLButtonElement);
    const selectedIndex = options.findIndex(
      (option) => option.getAttribute('aria-selected') === 'true',
    );
    const currentIndex = activeIndex >= 0 ? activeIndex : Math.max(selectedIndex, 0);
    const nextIndex =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? options.length - 1
          : Math.min(
              Math.max(currentIndex + (event.key === 'ArrowDown' ? 1 : -1), 0),
              options.length - 1,
            );
    this.focusDropdownOption(dropdown, nextIndex);
  }

  @HostListener('document:click', ['$event'])
  closeDropdownOnOutsideClick(event: MouseEvent): void {
    const target = event.target;
    if (target instanceof Element && !target.closest('.filter-dropdown')) {
      this.openDropdown.set(null);
    }
  }

  private focusDropdownOption(dropdown: HTMLElement, index: number): void {
    dropdown.querySelectorAll<HTMLButtonElement>('[role="option"]')[index]?.focus();
  }

  private setDropdownPosition(trigger: HTMLElement | null): void {
    if (!trigger || typeof window === 'undefined') {
      return;
    }

    const rect = trigger.getBoundingClientRect();
    const availableAbove = Math.max(rect.top - 12, 0);
    const availableBelow = Math.max(window.innerHeight - rect.bottom - 12, 0);
    const maxHeight = Math.min(240, window.innerHeight * 0.4);
    const opensUp = availableBelow < maxHeight && availableAbove > availableBelow;
    const availableSpace = opensUp ? availableAbove : availableBelow;

    this.dropdownOpensUp.set(opensUp);
    this.dropdownMaxHeight.set(`${Math.max(60, Math.min(maxHeight, availableSpace - 8))}px`);
  }

  clearFilters(): void {
    this.selectedSize.set('');
    this.selectedGender.set('');
    this.selectedCategory.set('');
    this.selectedCondition.set('');
    this.selectedMinPrice.set(null);
    this.selectedMaxPrice.set(null);
    this.selectedLocation.set('');
    this.routeCategoryId = null;
    this.currentPage.set(1);
  }

  applyFilters(): void {
    this.filtersOpen.set(false);
    this.openDropdown.set(null);
    this.currentPage.set(1);
  }

  isFavorite(productId: number): boolean {
    return this.favoriteIds().has(productId);
  }

  canFavorite(product: Product): boolean {
    const userId = this.auth.usuarioId();
    return (
      this.auth.estaAutenticado() &&
      this.auth.rol() === 'USUARIO' &&
      userId !== null &&
      product.sellerId !== userId
    );
  }

  toggleFavorite(productId: number): void {
    if (!this.favoriteDataReady() || this.pendingFavoriteIds().has(productId)) return;

    this.favoriteError.set(null);
    this.pendingFavoriteIds.update((ids) => new Set(ids).add(productId));
    this.articuloService
      .toggleFavorito(productId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() =>
          this.pendingFavoriteIds.update((ids) => {
            const next = new Set(ids);
            next.delete(productId);
            return next;
          }),
        ),
      )
      .subscribe({
        next: ({ articuloId, isFavorite }) => {
          this.favoriteIds.update((ids) => {
            const next = new Set(ids);
            if (isFavorite) next.add(articuloId);
            else next.delete(articuloId);
            return next;
          });
        },
        error: () => this.favoriteError.set('No se pudo actualizar el favorito. Inténtalo de nuevo.'),
      });
  }

  isFavoritePending(productId: number): boolean {
    return this.pendingFavoriteIds().has(productId);
  }

  private toProduct(article: ArticuloResumen): Product {
    const firstPhoto = article.fotos?.[0]?.imagen;

    return {
      id: article.id,
      sellerId: article.vendedor_id,
      brand: article.marca ?? '',
      name: article.titulo,
      size: ETIQUETA_TALLA[article.talla],
      gender: ETIQUETA_GENERO[article.genero],
      category: article.categoria_nombre,
      categoryId: article.categoria_id,
      price: Number(article.precio),
      condition: ETIQUETA_CONSERVACION[article.estado_conservacion],
      description: article.descripcion,
      location: article.localizacion ?? '',
      imageUrl: firstPhoto && /^https?:\/\//i.test(firstPhoto) ? firstPhoto : null,
    };
  }
}
