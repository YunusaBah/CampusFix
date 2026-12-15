import api from './api.js'

// Dashboard permissions and data scope are enforced by the API using the
// authenticated account. The frontend never sends a user ID or role filter.
export async function fetchDashboard() {
  const { data } = await api.get('/dashboard')
  return data.data.dashboard
}
