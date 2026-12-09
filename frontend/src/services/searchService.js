import { apiRequest } from './api';

export const searchService = {
  suggestions: (query, signal) => apiRequest(`/search?q=${encodeURIComponent(query)}`, { signal }),
};
