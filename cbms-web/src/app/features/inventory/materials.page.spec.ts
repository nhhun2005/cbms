import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { testMaterial } from '../../testing/fixtures';
import { MaterialsPage } from './materials.page';
import { SessionService } from '../auth/session.service';
describe('material editing integration', () => {
  let page: MaterialsPage;
  let http: HttpTestingController;
  const base = environment.apiBaseUrl;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    TestBed.inject(SessionService).user.set({
      id: 'owner',
      name: 'Kiểm thử',
      phone: '0900000001',
      status: 'WORKING',
      roles: ['OWNER'],
      permissions: ['READ_INVENTORY', 'WRITE_INVENTORY'],
    });
    page = TestBed.createComponent(MaterialsPage).componentInstance;
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    try {
      http.verify();
    } finally {
      TestBed.resetTestingModule();
    }
  });
  it('accepts local fabric images but rejects paths outside the material directory', () => {
    page.edit({ ...testMaterial, imageUrl: '/assets/material/HP35-1.jpg' });
    const image = page.form.controls.imageUrl;
    expect(image.valid).toBe(true);
    image.setValue('/assets/material/../other.jpg');
    expect(image.invalid).toBe(true);
  });
  it('does not overwrite inventory with an old quantity when editing metadata', async () => {
    page.edit(testMaterial);
    page.form.controls.name.setValue('Tên mới');
    const save = page.save();
    const request = http.expectOne(`${base}/materials/${testMaterial.id}`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body.quantity).toBeNull();
    request.flush({ data: { ...testMaterial, name: 'Tên mới' } });
    await Promise.resolve();
    http.expectOne(`${base}/materials/page?page=0`).flush({
      data: {
        content: [{ ...testMaterial, name: 'Tên mới', quantity: 12 }],
        number: 0,
        totalPages: 1,
        totalElements: 1,
      },
    });
    http.expectNone(`${base}/stock-movements/history`);
    await save;
    expect(page.materials()[0].quantity).toBe(12);
    expect(page.opened()).toBe(false);
  });
  it('keeps the form and explicit error when a material update fails', async () => {
    page.edit(testMaterial);
    const save = page.save();
    http
      .expectOne(`${base}/materials/${testMaterial.id}`)
      .flush({ message: 'duplicate' }, { status: 409, statusText: 'Conflict' });
    await save;
    expect(page.opened()).toBe(true);
    expect(page.error()).toBeTruthy();
    expect(page.success()).toBe('');
  });
  it('blocks non-finite or negative prices and blank names', async () => {
    page.edit();
    page.form.setValue({ name: '   ', unit: 'm', description: '', price: -1, imageUrl: '' });
    await page.save();
    http.expectNone(`${base}/materials`);
    expect(page.form.invalid).toBe(true);
  });
});
