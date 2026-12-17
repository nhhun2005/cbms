import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { SuppliersPage } from './suppliers.page';

describe('supplier contact', () => {
  it('accepts phone numbers and email addresses with valid labels only', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    const contact = TestBed.createComponent(SuppliersPage).componentInstance.form.controls.contact;
    for (const value of ['0123456789', 'x.y+1@a-b.example.vn', 'sales@domain.com']) {
      contact.setValue(value);
      expect(contact.valid, value).toBe(true);
    }
    for (const value of [
      'abc@x..com',
      'a..b@example.com',
      '.a@example.com',
      'a@-x.com',
      'a@x-.com',
      'a'.repeat(65) + '@example.com',
      '+84999999999',
    ]) {
      contact.setValue(value);
      expect(contact.valid, value).toBe(false);
    }
  });
});
