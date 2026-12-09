import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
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

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);

  list(filters: ProductListParams = {}): Observable<ProductListResponse> {
    let params = new HttpParams();

    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    }

    return this.http.get<ProductListResponse>(`${environment.apiUrl}/products`, { params });
  }
}
