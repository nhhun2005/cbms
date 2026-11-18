import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { errorMessage } from './error-message';
describe('user-facing API errors', () => {
  it('distinguishes network, session, permission, missing, conflict and server errors', () => {
    const statuses = [0, 401, 403, 404, 409, 500];
    const messages = statuses.map((status) =>
      errorMessage(new HttpErrorResponse({ status, error: { message: 'secret-stack' } })),
    );
    expect(new Set(messages).size).toBe(statuses.length);
    expect(messages.every((message) => !message.includes('secret-stack'))).toBe(true);
  });
  it('accepts bounded validation messages and rejects HTML and stack traces', () => {
    expect(
      errorMessage(
        new HttpErrorResponse({ status: 400, error: { message: 'Insufficient stock' } }),
      ),
    ).toBe('Insufficient stock');
    expect(
      errorMessage(
        new HttpErrorResponse({ status: 400, error: { message: '<html>stack</html>' } }),
      ),
    ).not.toContain('<html>');
    expect(
      errorMessage(
        new HttpErrorResponse({ status: 400, error: { message: 'at secret.Service()' } }),
      ),
    ).not.toContain('Service');
  });
});
