import api from './api.js'

export async function listIssues(params = {}) {
  const { data } = await api.get('/issues', { params })
  return { issues: data.data.issues, pagination: data.meta || {} }
}
export async function getIssue(id) {
  const { data } = await api.get('/issues/' + id)
  return data.data.issue
}
export async function createIssue(payload) {
  const { data } = await api.post('/issues', payload)
  return data.data.issue
}
export async function updateIssue(id, payload) {
  const { data } = await api.put('/issues/' + id, payload)
  return data.data.issue
}
export async function deleteIssue(id) { await api.delete('/issues/' + id) }
export async function listCategories() {
  const { data } = await api.get('/categories')
  return data.data.categories
}
export async function uploadIssueImage(id, file) {
  const { data } = await api.post('/issues/' + id + '/image', file, { headers: { 'Content-Type': file.type }, timeout: 30000 })
  return data.data
}
export async function listComments(issueId) {
  const { data } = await api.get('/issues/' + issueId + '/comments', { params: { page: 1, limit: 100, sort: 'oldest' } })
  return data.data.comments
}
export async function addComment(issueId, body) {
  const { data } = await api.post('/issues/' + issueId + '/comments', { body })
  return data.data.comment
}

// Administrative issue operations. The API independently verifies the
// administrator role, target staff account and allowed workflow transition.
export async function getAssignmentWorkload() {
  const { data } = await api.get('/issues/assignment-workload')
  return data.data.staff
}
export async function assignIssue(id, assignedTo, note = '') {
  const { data } = await api.patch('/issues/' + id + '/assign', { assignedTo, note })
  return data.data.issue
}
export async function updateIssueStatus(id, status, note = '') {
  const { data } = await api.patch('/issues/' + id + '/status', { status, note })
  return data.data.issue
}
