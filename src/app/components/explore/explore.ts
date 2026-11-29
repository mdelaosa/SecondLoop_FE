import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ApiArticle, ExploreService } from './explore.service';

type Gender = 'Mujer' | 'Hombre' | 'Unisex';
type FilterName = 'size' | 'gender' | 'category' | 'condition';

interface Product {
  id: number;
  brand: string;
  name: string;
  size: string;
  gender: Gender;
  category: string;
  price: number;
  condition: string;
  description: string;
  imageUrl: string | null;
}

@Component({
  selector: 'app-explore',
  templateUrl: './explore.html',
  styleUrl: './explore.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Explore implements OnInit {
  private readonly exploreService = inject(ExploreService);

  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  readonly sizes = computed(() => {
    const order = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Única'];
    return [...new Set(this.products().map((product) => product.size))].sort((a, b) => {
      const aIndex = order.indexOf(a);
      const bIndex = order.indexOf(b);
      return (aIndex < 0 ? order.length : aIndex) - (bIndex < 0 ? order.length : bIndex);
    });
  });
  readonly genders = computed(() => {
    const order: Gender[] = ['Mujer', 'Hombre', 'Unisex'];
    return order
      .filter((gender) => this.products().some((product) => product.gender === gender))
      .map((gender) => ({ value: gender, label: gender }));
  });
  readonly categoryGroups = computed(() => {
    const categories = [...new Set(this.products().map((product) => product.category))].sort((a, b) =>
      a.localeCompare(b, 'es'),
    );
    return categories.length ? [{ label: 'Categorías', categories }] : [];
  });
  readonly conditions = computed(() => {
    const order = ['Nuevo', 'Como nuevo', 'Buen estado', 'Aceptable'];
    return order.filter((condition) => this.products().some((product) => product.condition === condition));
  });

  readonly searchTerm = signal('');
  readonly filtersOpen = signal(false);
  readonly openDropdown = signal<FilterName | null>(null);
  readonly dropdownOpensUp = signal(false);
  readonly dropdownMaxHeight = signal('min(240px, 40vh)');
  readonly selectedSize = signal('');
  readonly selectedGender = signal('');
  readonly selectedCategory = signal('');
  readonly selectedCondition = signal('');
  readonly favoriteIds = signal<Set<number>>(new Set());

  ngOnInit(): void {
    this.exploreService.getArticles().subscribe({
      next: (articles) => {
        this.products.set(articles.map((article) => this.toProduct(article)));
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('No se pudieron cargar los artículos. Comprueba que el backend esté en marcha.');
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

    return this.products().filter((product) => {
      const searchableText =
        `${product.brand} ${product.name} ${product.size} ${product.gender} ${product.condition} ${product.description}`.toLocaleLowerCase('es');

      return (
        (!term || searchableText.includes(term)) &&
        (!size || product.size === size) &&
        (!gender || product.gender === gender) &&
        (!category || product.category === category) &&
        (!condition || product.condition === condition)
      );
    });
  });

  onSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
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
        break;
      case 'condition':
        this.selectedCondition.set(value);
        break;
    }

    this.openDropdown.set(null);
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
  }

  isFavorite(productId: number): boolean {
    return this.favoriteIds().has(productId);
  }

  toggleFavorite(productId: number): void {
    this.favoriteIds.update((favorites) => {
      const nextFavorites = new Set(favorites);
      if (nextFavorites.has(productId)) {
        nextFavorites.delete(productId);
      } else {
        nextFavorites.add(productId);
      }
      return nextFavorites;
    });
  }

  private toProduct(article: ApiArticle): Product {
    const genderLabels: Record<ApiArticle['genero'], Gender> = {
      H: 'Hombre',
      M: 'Mujer',
      UNISEX: 'Unisex',
    };
    const conditionLabels: Record<ApiArticle['estado_conservacion'], string> = {
      NUEVO: 'Nuevo',
      COMO_NUEVO: 'Como nuevo',
      BUEN_ESTADO: 'Buen estado',
      ACEPTABLE: 'Aceptable',
    };
    const firstPhoto = article.fotos?.[0]?.imagen;

    return {
      id: article.id,
      brand: article.marca ?? '',
      name: article.titulo,
      size: article.talla === 'UNICA' ? 'Única' : article.talla,
      gender: genderLabels[article.genero],
      category: article.categoria_nombre,
      price: Number(article.precio),
      condition: conditionLabels[article.estado_conservacion],
      description: article.descripcion,
      imageUrl: firstPhoto && /^https?:\/\//i.test(firstPhoto) ? firstPhoto : null,
    };
  }
}
