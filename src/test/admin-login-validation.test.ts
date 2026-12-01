import { describe, expect, it } from 'vitest';
import { adminLoginSchema } from '@/lib/admin-login-validation';

describe('Administrator email validation', () => {
  it('rejects an email without an at sign', () => {
    expect(adminLoginSchema.safeParse({ email: 'CFAARTES_gmail.com', password: 'test-password' }).success).toBe(false);
  });
  it('normalizes a valid email without altering the entered password', () => {
    expect(adminLoginSchema.parse({ email: '  CFAARTES@gmail.com ', password: 'Test-password' })).toEqual({ email: 'cfaartes@gmail.com', password: 'Test-password' });
  });
});