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

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = axios.create({ baseURL: environment.apiUrl });

  list(filters: ProductListParams = {}, signal?: AbortSignal): Observable<ProductListResponse> {
    return from(
      this.http
        .get<ProductListResponse>('/products', { params: filters, signal })
        .then((response) => response.data)
    );
  }
}
