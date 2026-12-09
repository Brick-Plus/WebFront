import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  ProductService,
  type Product,
  type ProductListParams,
  type ProductListResponse,
  type ProductSort
} from '../../core/services/product.service';

type FilterCriterion = 'legoType' | 'condition' | 'categoryId' | 'subtheme' | 'figureCondition';

@Component({
  selector: 'app-catalogue',
  standalone: true,
  templateUrl: './catalogue.component.html',
  styleUrl: './catalogue.component.scss'
})
export class CatalogueComponent {
  private readonly productService = inject(ProductService);
  protected readonly searchTerm = signal('');
  protected readonly sortCriterion = signal<ProductSort>('-popularity');
  protected readonly selectedFilters = signal<Record<FilterCriterion, string>>({
    legoType: '',
    condition: '',
    categoryId: '',
    subtheme: '',
    figureCondition: ''
  });
  protected readonly availableOnly = signal(false);
  protected readonly currentPage = signal(1);
  protected readonly pageSize = 8;
  protected readonly favoriteIds = signal<string[]>([]);
  protected readonly cartIds = signal<string[]>([]);
  protected readonly placeholderImage = '/assets/images/catalogue-placeholder.svg';

  protected readonly sortCriteria: { key: ProductSort; label: string }[] = [
    { key: '-popularity', label: 'Popularité' },
    { key: '-releaseDate', label: 'Date de sortie' },
    { key: '-rating', label: 'Avis moyens' },
    { key: 'price', label: 'Prix croissant' },
    { key: '-price', label: 'Prix décroissant' }
  ];

  protected readonly filterCriteria: { key: FilterCriterion; label: string }[] = [
    { key: 'legoType', label: 'Type de LEGO' },
    { key: 'condition', label: 'État du set' },
    { key: 'categoryId', label: 'Gamme' },
    { key: 'subtheme', label: 'Sous-thème' },
    { key: 'figureCondition', label: 'État de la figurine' }
  ];

  protected readonly products = rxResource<ProductListResponse, ProductListParams>({
    params: () => {
      const query = this.searchTerm().trim();
      const filters = this.selectedFilters();
      return {
        q: query || undefined,
        categoryId: filters.categoryId || undefined,
        subtheme: filters.subtheme || undefined,
        legoType: filters.legoType || undefined,
        condition: filters.condition || undefined,
        figureCondition: filters.figureCondition || undefined,
        inStock: this.availableOnly() || (query ? true : undefined),
        sort: this.sortCriterion(),
        page: this.currentPage(),
        limit: this.pageSize
      };
    },
    stream: ({ params, abortSignal }) => this.productService.list(params, abortSignal)
  });

  protected readonly productItems = computed(() =>
    this.products.hasValue() ? this.products.value().data : []
  );
  protected readonly totalPages = computed(() => {
    if (!this.products.hasValue()) {
      return 1;
    }

    const meta = this.products.value().meta;
    return Math.max(1, Math.ceil(meta.total / meta.limit));
  });
  protected readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1)
  );

  protected loadErrorMessage(): string {
    return this.productService.describeError(this.products.error());
  }

  protected updateSearch(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.searchTerm.set(target.value);
      this.currentPage.set(1);
    }
  }

  protected updateSort(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      const criterion = this.sortCriteria.find((option) => option.key === target.value);
      if (criterion) {
        this.sortCriterion.set(criterion.key);
        this.currentPage.set(1);
      }
    }
  }

  protected filterOptions(criterion: FilterCriterion): string[] {
    return Array.from(
      new Set(
        this.productItems()
          .map((product) => product[criterion])
          .filter((value): value is string => typeof value === 'string' && value.length > 0)
      )
    );
  }

  protected updateFilter(criterion: FilterCriterion, event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      const value = target.value;
      if (!value || this.filterOptions(criterion).includes(value)) {
        this.selectedFilters.update((filters) => ({ ...filters, [criterion]: value }));
        this.currentPage.set(1);
      }
    }
  }

  protected updateAvailability(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.availableOnly.set(target.checked);
      this.currentPage.set(1);
    }
  }

  protected setPage(page: number): void {
    this.currentPage.set(Math.min(Math.max(page, 1), this.totalPages()));
  }

  protected formatPrice(priceInCents: number, currency: string): string {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(priceInCents / 100);
  }

  protected imageFor(product: Product): string {
    return product.images?.[0] || this.placeholderImage;
  }

  protected isFavorite(productId: string): boolean {
    return this.favoriteIds().includes(productId);
  }

  protected toggleFavorite(productId: string): void {
    this.favoriteIds.update((ids) =>
      ids.includes(productId) ? ids.filter((id) => id !== productId) : [...ids, productId]
    );
  }

  protected isInCart(productId: string): boolean {
    return this.cartIds().includes(productId);
  }

  protected toggleCart(productId: string): void {
    this.cartIds.update((ids) =>
      ids.includes(productId) ? ids.filter((id) => id !== productId) : [...ids, productId]
    );
  }
}
