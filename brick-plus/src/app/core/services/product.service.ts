import { Injectable } from '@angular/core';
import axios from 'axios';
import { from, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type ProductSort =
  | 'popularity'
  | '-popularity'
  | 'releaseDate'
  | '-releaseDate'
  | 'rating'
  | '-rating'
  | 'price'
  | '-price';

export interface Product {
  id: string;
  name: string;
  description?: string;
  reference?: string;
  price: number;
  currency: string;
  categoryId: string;
  subtheme?: string;
  legoType?: string;
  condition?: string;
  figureCondition?: string;
  releaseDate?: string;
  images?: string[];
  stockQuantity?: number;
  availability?: 'available' | 'unavailable';
  inStock: boolean;
  earlyAccess?: boolean;
  popularity?: number;
  averageRating?: number;
  reviewCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductListResponse {
  data: Product[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface ProductListParams {
  q?: string;
  categoryId?: string;
  subtheme?: string;
  legoType?: string;
  condition?: string;
  figureCondition?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort?: ProductSort;
  page?: number;
  limit?: number;
}

interface LaravelProduct {
  id: number | string;
  name: string;
  description?: string | null;
  price: number | string;
  category_id: number | string;
  lego_reference?: string | null;
  pictures?: string[] | string | null;
  state?: string | null;
  stock?: number | string;
  created_at?: string;
  updated_at?: string;
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = axios.create({ baseURL: environment.apiUrl });

  list(filters: ProductListParams = {}, signal?: AbortSignal): Observable<ProductListResponse> {
    return from(
      this.http
        .get<ProductListResponse | LaravelProduct[]>('/products', { params: filters, signal })
        .then(({ data }) =>
          Array.isArray(data) ? this.normalizeLaravelProducts(data, filters) : data
        )
    );
  }

  describeError(error: unknown): string {
    if (axios.isAxiosError(error)) {
      if (!error.response) {
        return `Impossible de joindre l’API à ${this.http.defaults.baseURL}. Vérifiez son démarrage et le paramètre CORS.`;
      }

      return `L’API a répondu avec le statut HTTP ${error.response.status}.`;
    }

    return error instanceof Error
      ? `Impossible de traiter la réponse de l’API : ${error.message}`
      : 'Impossible de traiter la réponse de l’API.';
  }

  private normalizeLaravelProducts(
    records: LaravelProduct[],
    filters: ProductListParams
  ): ProductListResponse {
    let products = records.map((record): Product => {
      const price = Number(record.price);
      const stockQuantity = Number(record.stock ?? 0);
      if (!Number.isFinite(price) || !Number.isFinite(stockQuantity)) {
        throw new Error('Un produit contient un prix ou un stock invalide.');
      }

      const pictures =
        typeof record.pictures === 'string'
          ? [record.pictures]
          : (record.pictures ?? []).filter((picture): picture is string => typeof picture === 'string');

      return {
        id: String(record.id),
        name: record.name,
        description: record.description ?? undefined,
        reference: record.lego_reference ?? undefined,
        price: Math.round(price * 100),
        currency: 'EUR',
        categoryId: String(record.category_id),
        condition: record.state ?? undefined,
        images: pictures,
        stockQuantity,
        availability: stockQuantity > 0 ? 'available' : 'unavailable',
        inStock: stockQuantity > 0,
        createdAt: record.created_at,
        updatedAt: record.updated_at
      };
    });

    const query = filters.q?.trim().toLocaleLowerCase();
    products = products.filter((product) => {
      const matchesQuery =
        !query ||
        `${product.name} ${product.description ?? ''} ${product.reference ?? ''}`
          .toLocaleLowerCase()
          .includes(query);
      const matchesFilters =
        (!filters.categoryId || product.categoryId === filters.categoryId) &&
        (!filters.condition || product.condition === filters.condition) &&
        (!filters.subtheme || product.subtheme === filters.subtheme) &&
        (!filters.legoType || product.legoType === filters.legoType) &&
        (!filters.figureCondition || product.figureCondition === filters.figureCondition) &&
        (filters.inStock !== true || product.inStock) &&
        (filters.minPrice === undefined || product.price >= filters.minPrice) &&
        (filters.maxPrice === undefined || product.price <= filters.maxPrice);

      return matchesQuery && matchesFilters;
    });

    const sortField = filters.sort?.replace(/^-/, '');
    if (sortField === 'price') {
      products = products.sort((first, second) =>
        filters.sort?.startsWith('-') ? second.price - first.price : first.price - second.price
      );
    }

    const page = filters.page ?? 1;
    const limit = filters.limit ?? products.length;
    const total = products.length;
    const start = (page - 1) * limit;

    return {
      data: products.slice(start, start + limit),
      meta: { page, limit, total }
    };
  }
}
