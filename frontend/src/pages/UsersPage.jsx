/** Administrator user workspace: provision maintenance accounts and manage existing users. */
import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { getApiError } from '../services/api.js'
import { createMaintenanceUser, listUsers, updateManagedUser } from '../services/userService.js'

const blank = { name: '', email: '', phone: '', password: '', role: 'maintenance' }

export default function UsersPage() {
  const [users, setUsers] = useState([])
  const [pagination, setPagination] = useState({})
  const [filters, setFilters] = useState({ search: '', role: '', status: '', page: 1, limit: 10 })
  const [form, setForm] = useState(blank)
  const [editing, setEditing] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      const result = await listUsers(Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '')))
      setUsers(result.users)
      setPagination(result.pagination)
    } catch (error) {
      toast.error(getApiError(error))
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    const task = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(task)
  }, [load])

  const filter = (key, value) => {
    setLoading(true)
    setFilters(old => ({ ...old, [key]: value, page: 1 }))
  }

  const closeModal = (force = false) => {
    if (saving && !force) return
    setModalOpen(false)
    setEditing(null)
    setForm(blank)
  }

  const openCreate = () => {
    setEditing(null)
    setForm(blank)
    setModalOpen(true)
  }

  const edit = (user) => {
    setEditing(user)
    setForm({ name: user.name, email: user.email, phone: user.phone || '', password: '', role: user.role })
    setModalOpen(true)
  }

  const submit = async (event) => {
    event.preventDefault()
    if (form.name.trim().length < 2) return toast.error('Enter a name with at least 2 characters')
    if (!editing && (!form.email.trim() || form.password.length < 8)) return toast.error('Enter a valid email and password of at least 8 characters')
    setSaving(true)
    try {
      if (editing) {
        await updateManagedUser(editing._id, { name: form.name.trim(), phone: form.phone || null, role: form.role })
      } else {
        // The API assigns the maintenance role; the UI-only role is not sent.
        const { name, email, phone, password } = form
        await createMaintenanceUser({ name: name.trim(), email: email.trim(), phone: phone || null, password })
      }
      toast.success(editing ? 'User updated' : 'Maintenance account created')
      closeModal(true)
      await load()
    } catch (error) {
      toast.error(getApiError(error))
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (user) => {
    try {
      await updateManagedUser(user._id, { isActive: !user.isActive })
      toast.success('Account status updated')
      await load()
    } catch (error) {
      toast.error(getApiError(error))
    }
  }

  return (
    <>
      <div className="dashboard-heading admin-page-heading">
        <div><span className="dashboard-eyebrow">ADMINISTRATION</span><h1>User management</h1></div>
        <button type="button" className="btn btn-campus admin-create-button" onClick={openCreate}>
          <i className="bi bi-person-plus-fill me-2" />Create staff
        </button>
      </div>
      <section className="dashboard-panel admin-management-panel">
        <div className="panel-heading"><div><h2>Campus users</h2></div></div>
        <div className="admin-management-filters">
          <input className="form-control" aria-label="Search users" placeholder="Search name or email…" value={filters.search} onChange={e => filter('search', e.target.value)} />
          <select className="form-select" aria-label="Filter role" value={filters.role} onChange={e => filter('role', e.target.value)}>
            <option value="">All roles</option><option value="student">Student</option><option value="admin">Admin</option><option value="maintenance">Maintenance</option>
          </select>
          <select className="form-select" aria-label="Filter status" value={filters.status} onChange={e => filter('status', e.target.value)}>
            <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
          </select>
        </div>
        {loading ? <div className="issue-state"><span className="spinner-border spinner-border-sm me-2" />Loading users…</div> : !users.length ? <div className="issue-state">No users match these filters.</div> : (
          <div className="table-responsive"><table className="table align-middle">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>
            <tbody>{users.map(user => (
              <tr key={user._id}>
                <td>{user.name}</td><td>{user.email}</td><td className="text-capitalize">{user.role}</td>
                <td><span className={'badge ' + (user.isActive ? 'text-bg-success' : 'text-bg-secondary')}>{user.isActive ? 'Active' : 'Inactive'}</span></td>
                <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                <td className="text-nowrap"><button className="btn btn-sm btn-outline-secondary me-1" onClick={() => edit(user)}>Edit</button><button className="btn btn-sm btn-outline-danger" onClick={() => toggleActive(user)}>{user.isActive ? 'Deactivate' : 'Activate'}</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <div className="issue-pagination"><span>{pagination.total || 0} users · Page {pagination.page || 1} of {pagination.totalPages || 1}</span><div><button className="btn btn-sm btn-outline-secondary me-2" disabled={!pagination.hasPreviousPage} onClick={() => filter('page', pagination.previousPage)}>Previous</button><button className="btn btn-sm btn-outline-secondary" disabled={!pagination.hasNextPage} onClick={() => filter('page', pagination.nextPage)}>Next</button></div></div>
      </section>

      {modalOpen && (
        <div className="admin-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) closeModal() }}>
          <section className="admin-modal-card" role="dialog" aria-modal="true" aria-labelledby="staff-modal-title">
            <div className="admin-modal-heading">
              <div><span className="dashboard-eyebrow">STAFF ACCOUNT</span><h2 id="staff-modal-title">{editing ? 'Edit user' : 'Create staff account'}</h2></div>
              <button type="button" className="admin-modal-close" aria-label="Close dialog" onClick={closeModal}><i className="bi bi-x-lg" /></button>
            </div>
            <form className="admin-management-form" onSubmit={submit}>
              <label>Name<input className="form-control" required minLength="2" maxLength="80" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
              {editing && <label>Role<select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}><option value="student">Student</option><option value="admin">Administrator</option><option value="maintenance">Maintenance</option></select></label>}
              {!editing && <label>Email<input className="form-control" type="email" required maxLength="254" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>}
              <label>Phone<input className="form-control" maxLength="25" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></label>
              {!editing && <label>Temporary password<input className="form-control" type="password" required minLength="8" maxLength="72" autoComplete="new-password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label>}
              <div className="admin-modal-actions">
                <button type="button" className="btn btn-light" onClick={closeModal} disabled={saving}>Cancel</button>
                <button className="btn btn-campus" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create staff account'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  )
}
