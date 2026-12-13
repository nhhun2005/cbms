import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Material } from '../../core/models/domain.models';
import { errorMessage } from '../../core/error-message';
import { ConfirmationService } from '../../shared/confirmation.service';
import { nonBlank, nonNegativeNumber } from '../../shared/validators';
import { SessionService } from '../auth/session.service';
import { InventoryApi } from './inventory.api';

@Component({
  selector: 'app-materials-page',
  imports: [ReactiveFormsModule, CurrencyPipe, DecimalPipe, RouterLink],
  templateUrl: './materials.page.html',
})
export class MaterialsPage implements OnInit {
  private readonly api = inject(InventoryApi);
  private readonly session = inject(SessionService);
  readonly canEdit = computed(
    () => this.session.managesOrders() && this.session.has('WRITE_INVENTORY'),
  );
  private readonly confirm = inject(ConfirmationService);
  readonly materials = signal<Material[]>([]);
  readonly usedMaterialIds = signal(new Set<string>());
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly editing = signal<Material | null>(null);
  readonly selectedMaterial = signal<Material | null>(null);
  readonly opened = signal(false);
  readonly correction = signal<Material | null>(null);
  readonly query = signal('');
  readonly page = signal(0);
  readonly filtered = computed(() =>
    this.materials().filter((m) =>
      `${m.name} ${m.id}`.toLocaleLowerCase('vi').includes(this.query().toLocaleLowerCase('vi')),
    ),
  );
  readonly visible = computed(() =>
    this.filtered().slice(this.page() * 15, (this.page() + 1) * 15),
  );
  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [nonBlank, Validators.maxLength(100)],
    }),
    unit: new FormControl('', {
      nonNullable: true,
      validators: [nonBlank, Validators.maxLength(50)],
    }),
    description: new FormControl('', { nonNullable: true }),
    price: new FormControl<number | null>(null, [Validators.required, nonNegativeNumber]),
    imageUrl: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(500), Validators.pattern(/^$|^https?:\/\/.+/)],
    }),
  });
  readonly quantity = new FormControl<number | null>(null, [
    Validators.required,
    nonNegativeNumber,
  ]);
  readonly correctionReason = new FormControl('', {
    nonNullable: true,
    validators: [nonBlank, Validators.maxLength(255)],
  });
  ngOnInit(): void {
    void this.load();
  }
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const [materials, movements] = await Promise.all([
        firstValueFrom(this.api.materials()),
        firstValueFrom(this.api.history()),
      ]);
      this.materials.set(materials);
      this.usedMaterialIds.set(new Set(movements.map((m) => m.materialId)));
      this.page.set(Math.min(this.page(), Math.max(0, Math.ceil(this.filtered().length / 15) - 1)));
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.page.set(0);
  }
  edit(material?: Material): void {
    if (!this.canEdit()) return;
    this.editing.set(material ?? null);
    this.opened.set(true);
    this.form.reset({
      name: material?.name ?? '',
      unit: material?.unit ?? '',
      description: material?.description ?? '',
      price: material?.price ?? null,
      imageUrl: material?.imageUrl ?? '',
    });
  }
  async save(): Promise<void> {
    if (this.busy() || !this.canEdit()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    try {
      const value = this.form.getRawValue();
      const input = {
        name: value.name.trim(),
        unit: value.unit.trim(),
        description: value.description.trim() || null,
        price: value.price!,
        imageUrl: value.imageUrl.trim() || null,
        quantity: this.editing() ? null : 0,
      };
      const material = this.editing();
      await firstValueFrom(
        material ? this.api.updateMaterial(material.id, input) : this.api.createMaterial(input),
      );
      this.opened.set(false);
      this.success.set('Đã lưu vật tư.');
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
  correct(material: Material): void {
    if (!this.canEdit()) return;
    this.correction.set(material);
    this.correctionReason.reset();
    this.quantity.setValue(material.quantity);
    this.quantity.markAsUntouched();
  }
  async saveCorrection(): Promise<void> {
    const material = this.correction();
    if (!material || this.busy() || !this.canEdit()) return;
    if (this.quantity.invalid || this.correctionReason.invalid) {
      this.quantity.markAsTouched();
      this.correctionReason.markAsTouched();
      return;
    }
    if (
      !(await this.confirm.ask(
        'Điều chỉnh tồn kho?',
        `Đặt tồn kho ${material.name} thành ${this.quantity.value} ${material.unit} để sửa sai nhập liệu?`,
        true,
      ))
    )
      return;
    this.busy.set(true);
    this.error.set('');
    try {
      await firstValueFrom(
        this.api.correctStock(
          material.id,
          this.quantity.value!,
          this.correctionReason.value.trim(),
        ),
      );
      this.correction.set(null);
      this.success.set('Đã điều chỉnh số lượng tồn.');
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
  async remove(material: Material): Promise<void> {
    if (!this.canEdit()) return;
    if (this.busy() || this.usedMaterialIds().has(material.id)) return;
    if (
      !(await this.confirm.ask(
        'Xóa vật tư?',
        `Xóa ${material.name}? Vật tư đã có giao dịch sẽ không thể xóa.`,
        true,
      ))
    )
      return;
    this.busy.set(true);
    this.error.set('');
    try {
      await firstValueFrom(this.api.deleteMaterial(material.id));
      this.success.set('Đã xóa vật tư.');
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
