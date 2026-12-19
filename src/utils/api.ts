import { clearActiveToken, handleLocalRequest, saveActiveToken } from './localDb';

export function setStoredToken(token: string): void {
  saveActiveToken(token);
}

export function clearStoredToken(): void {
  clearActiveToken();
}

export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  return handleLocalRequest<T>(url, options);
}
