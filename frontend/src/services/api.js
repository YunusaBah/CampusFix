import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// The backend currently issues bearer access tokens; never put secrets in VITE_ variables.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('campusfix_access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.skipAuthRedirect) {
      window.dispatchEvent(new CustomEvent('campusfix:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export const getApiError = (error) =>
  error.response?.data?.message || error.response?.data?.error?.message || error.message || 'Something went wrong. Please try again.'

export default api
