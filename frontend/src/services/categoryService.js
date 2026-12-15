import api from './api.js'

export async function listManagedCategories(params = {}) {
  const { data } = await api.get('/categories', { params })
  return data.data.categories
}
export async function createCategory(payload) {
  const { data } = await api.post('/categories', payload)
  return data.data.category
}
export async function updateCategory(id, payload) {
  const { data } = await api.patch('/categories/' + id, payload)
  return data.data.category
}
export async function deactivateCategory(id) {
  const { data } = await api.delete('/categories/' + id)
  return data.data.category
}
