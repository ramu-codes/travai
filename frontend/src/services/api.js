/**
 * File: src/services/api.js
 * Purpose: Centralizes JSON requests, bearer authentication and API errors.
 * Used by: Authentication, destination, planner and trip services.
 * Security: Only the session token is attached; secrets remain on the backend.
 */
const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3001/api' : '/api')).replace(/\/$/, '');
const REQUEST_TIMEOUT_MS = 20000;

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest(endpoint, { timeoutMs = REQUEST_TIMEOUT_MS, anonymous = false, ...options } = {}) {
  const token = localStorage.getItem('travai-token');
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (token && !anonymous) headers.set('Authorization', `Bearer ${token}`);
  const timeoutController = new AbortController();
  const timeout = window.setTimeout(() => timeoutController.abort(), timeoutMs);
  const signal = options.signal ? AbortSignal.any([options.signal, timeoutController.signal]) : timeoutController.signal;
  let response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, { ...options, headers, signal });
  } catch (error) {
    if (error.name === 'AbortError' && !options.signal?.aborted) throw new ApiError('The server took too long to respond. Please try again.', 408);
    if (error.name === 'AbortError') throw error;
    throw new ApiError('TravAI could not reach the server. Check your connection and try again.', 0);
  } finally {
    window.clearTimeout(timeout);
  }
  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : null;
  if (!response.ok) throw new ApiError(payload?.message || 'The request could not be completed.', response.status, payload?.details);
  return response.status === 204 ? null : payload;
}
