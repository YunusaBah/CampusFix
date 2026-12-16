import api from './api.js'

export async function listUsers(params = {}) {
  const { data } = await api.get('/users', { params })
  return { users: data.data.users, pagination: data.meta }
}
export async function createMaintenanceUser(payload) {
  const { data } = await api.post('/users/maintenance', payload)
  return data.data.user
}
export async function updateManagedUser(id, payload) {
  const { data } = await api.patch('/users/' + id, payload)
  return data.data.user
}
