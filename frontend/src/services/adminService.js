/** Authenticated administrator API used only by the protected admin console. */
import { apiRequest } from './api';

export const adminService = {
  uploadImage(file) {
    const body = new FormData();
    body.set('file', file);
    return apiRequest('/upload/image', { method: 'POST', body, timeoutMs: 35000 });
  },
  experience: () => apiRequest('/experience', { anonymous: true }),
  updateExperience: (values) => apiRequest('/admin/experience', { method: 'PUT', body: JSON.stringify(values) }),
  states: () => apiRequest('/admin/states'),
  saveState: (id, values) => apiRequest(id ? `/admin/states/${id}` : '/admin/states', {
    method: id ? 'PUT' : 'POST', body: JSON.stringify(values),
  }),
  blogs: () => apiRequest('/admin/blogs'),
  createBlog: (values) => apiRequest('/admin/blogs', { method: 'POST', body: JSON.stringify(values) }),
  updateBlog: (id, values) => apiRequest(`/admin/blogs/${id}`, { method: 'PUT', body: JSON.stringify(values) }),
  deleteBlog: (id) => apiRequest(`/admin/blogs/${id}`, { method: 'DELETE' }),
  stats: () => apiRequest('/admin/stats'),
  users: () => apiRequest('/admin/users'),
  destinations: () => apiRequest('/admin/places'),
  createDestination: (values) => apiRequest('/admin/places', { method: 'POST', body: JSON.stringify(values) }),
  updateDestination: (id, values) => apiRequest(`/admin/places/${id}`, { method: 'PUT', body: JSON.stringify(values) }),
  deleteDestination: (id) => apiRequest(`/admin/places/${id}`, { method: 'DELETE' }),
  setRole: (id, role) => apiRequest(`/admin/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role }) }),
  setAccountStatus: (id, accountStatus) => apiRequest(`/admin/users/${id}/status`, { method: 'PUT', body: JSON.stringify({ accountStatus }) }),
  deleteUser: (id) => apiRequest(`/admin/users/${id}`, { method: 'DELETE' }),
  health: () => apiRequest('/health'),
};
