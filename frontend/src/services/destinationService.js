/** File: src/services/destinationService.js — Public destination list/detail API. */
import { apiRequest } from './api';
export const destinationService = {
  filters: (signal) => apiRequest('/places/filters', { signal }),
  states: (signal) => apiRequest('/states', { signal }),
  list(filters = {}, signal) {
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== '' && value !== undefined));
    return apiRequest(`/places?${query}`, { signal });
  },
  get: (slug, signal) => apiRequest(`/places/${encodeURIComponent(slug)}`, { signal }),
};
