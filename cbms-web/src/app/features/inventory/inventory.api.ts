import { ListPage } from '../../shared/paged-list';
import { Injectable, inject } from '@angular/core';
import { ApiClient } from '../../core/api/api-client';
import { Material, MaterialInput, Movement, Supplier } from '../../core/models/domain.models';
@Injectable({ providedIn: 'root' })
export class InventoryApi {
  private readonly api = inject(ApiClient);
  materials(page = 0, query = '') {
    return this.api.get<ListPage<Material>>('/materials/page', { page, query });
  }
  createMaterial(input: MaterialInput) {
    return this.api.post<Material>('/materials', input);
  }
  updateMaterial(id: string, input: MaterialInput) {
    return this.api.put<Material>(`/materials/${id}`, input);
  }
  correctStock(id: string, quantity: number, reason: string) {
    return this.api.patch<Material>(`/materials/${id}/stock-correction`, { quantity, reason });
  }
  deleteMaterial(id: string) {
    return this.api.delete(`/materials/${id}`);
  }
  suppliers(page = 0, query = '') {
    return this.api.get<ListPage<Supplier>>('/suppliers/page', { page, query });
  }
  saveSupplier(input: Pick<Supplier, 'name' | 'contact'>, id?: string) {
    return id
      ? this.api.put<Supplier>(`/suppliers/${id}`, input)
      : this.api.post<Supplier>('/suppliers', input);
  }
  deleteSupplier(id: string) {
    return this.api.delete(`/suppliers/${id}`);
  }
  sources(page: number, query: string) {
    return this.api.get<ListPage<Pick<Supplier, 'id' | 'name'>>>('/stock-movements/sources', {
      page,
      query,
    });
  }
  history(
    page: number,
    filters: {
      type?: string;
      materialId?: string;
      supplierId?: string;
      from?: string;
      to?: string;
    } = {},
  ) {
    return this.api.get<ListPage<Movement>>('/stock-movements/history/page', {
      page,
      size: 20,
      ...filters,
    });
  }
  movement(id: string) {
    return this.api.get<Movement>(`/stock-movements/${id}`);
  }
  stockIn(materialId: string, supplierId: string, quantity: number) {
    return this.api.post<Movement>('/stock-movements/in', { materialId, supplierId, quantity });
  }
  issuedMaterials(orderId: string, page: number) {
    return this.api.get<ListPage<Pick<Material, 'id' | 'name' | 'unit' | 'quantity'>>>(
      `/stock-movements/orders/${orderId}/materials`,
      { page },
    );
  }
  stockOut(materialId: string, orderId: string, quantity: number) {
    return this.api.post<Movement>('/stock-movements/out', { materialId, orderId, quantity });
  }
  deleteMovement(id: string) {
    return this.api.delete(`/stock-movements/${id}`);
  }
}
