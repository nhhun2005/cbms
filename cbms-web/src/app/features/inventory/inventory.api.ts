import { Injectable, inject } from '@angular/core';
import { ApiClient } from '../../core/api/api-client';
import { Material, MaterialInput, Movement, Supplier } from '../../core/models/domain.models';
@Injectable({ providedIn: 'root' })
export class InventoryApi {
  private readonly api = inject(ApiClient);
  materials() {
    return this.api.get<Material[]>('/materials');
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
  suppliers() {
    return this.api.get<Supplier[]>('/suppliers');
  }
  saveSupplier(input: Pick<Supplier, 'name' | 'contact'>, id?: string) {
    return id
      ? this.api.put<Supplier>(`/suppliers/${id}`, input)
      : this.api.post<Supplier>('/suppliers', input);
  }
  deleteSupplier(id: string) {
    return this.api.delete(`/suppliers/${id}`);
  }
  history(
    filters: {
      type?: string;
      materialId?: string;
      supplierId?: string;
      from?: string;
      to?: string;
    } = {},
  ) {
    return this.api.get<Movement[]>('/stock-movements/history', filters);
  }
  movement(id: string) {
    return this.api.get<Movement>(`/stock-movements/${id}`);
  }
  stockIn(materialId: string, supplierId: string, quantity: number) {
    return this.api.post<Movement>('/stock-movements/in', { materialId, supplierId, quantity });
  }
  stockOut(materialId: string, orderId: string, quantity: number) {
    return this.api.post<Movement>('/stock-movements/out', { materialId, orderId, quantity });
  }
  deleteMovement(id: string) {
    return this.api.delete(`/stock-movements/${id}`);
  }
}
