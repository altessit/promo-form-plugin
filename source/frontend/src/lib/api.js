import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Configure axios to send credentials
axios.defaults.withCredentials = true;

export const api = {
  // Auth
  login: (data) => axios.post(`${API}/auth/login`, data),
  logout: () => axios.post(`${API}/auth/logout`),
  getMe: () => axios.get(`${API}/auth/me`),

  // Companies
  getCompanies: () => axios.get(`${API}/companies`),
  getCompany: (id) => axios.get(`${API}/companies/${id}`),
  createCompany: (data) => axios.post(`${API}/companies`, data),
  updateCompany: (id, data) => axios.put(`${API}/companies/${id}`, data),
  deleteCompany: (id) => axios.delete(`${API}/companies/${id}`),

  // Image Upload
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return axios.post(`${API}/upload/image`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  getImageUrl: (path) => `${API}/images/${path}`,

  // Registrations
  getRegistrations: () => axios.get(`${API}/registrations`),
  createRegistration: (data) => axios.post(`${API}/registrations`, data),
  deleteRegistration: (id) => axios.delete(`${API}/registrations/${id}`),
  resendEmail: (id) => axios.post(`${API}/registrations/${id}/resend-email`),

  // Stats
  getStats: () => axios.get(`${API}/stats`),

  // Export
  exportRegistrations: () => `${API}/export/registrations`,

  // Form Settings
  getFormSettings: () => axios.get(`${API}/settings/form`),
  updateFormSettings: (data) => axios.put(`${API}/settings/form`, data),
};

export default api;
