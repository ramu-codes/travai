import { apiRequest } from './api';

export const blogService = {
  list(filters, signal) {
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ''));
    return apiRequest(`/blogs?${query}`, { signal });
  },
  get: (slug, signal) => apiRequest(`/blogs/${encodeURIComponent(slug)}`, { signal }),
};
