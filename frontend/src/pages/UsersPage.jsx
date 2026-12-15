import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { getApiError } from '../services/api.js'
import { createMaintenanceUser, listUsers, updateUser } from '../services/userService.js'

const initialForm = { name: '', email: '', phone: '', password: '' }
const roles = ['student', 'maintenance', 'admin']
export default function UsersPage() {
  const [users, setUsers] = useState([])
  const [pagination, setPagination] = useState({})
  const [filters, setFilters] = useState({ search: '', role: '', status: '', sort: 'newest', page: 1, limit: 15 })
  const [form, setForm] = useState(initialForm)
  const [editing, setEditing] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showCreate, setShowCreate] = useState(false)

  const load = useCallback(async () => {
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ''))
      const result = await listUsers(params)
      setUsers(result.users); setPagination(result.pagination)
    } catch (error) { toast.error(getApiError(error)) }
    finally { setLoading(false) }
  }, [filters])
  useEffect(() => { load() }, [load])
  const filter = (key, value) => { setLoading(true); setFilters(current => ({ ...current, [key]: value, page: 1 })) }
  const saveMaintenance = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      await createMaintenanceUser(form)
      toast.success('Maintenance account created')
      setForm(initialForm); setShowCreate(false); setLoading(true); await load()
    } catch (error) { toast.error(getApiError(error)) }
    finally { setSaving(false) }
  }
  const saveEdit = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      await updateUser(editing._id, { name: editing.name, phone: editing.phone || null, role: editing.role, isActive: editing.isActive })
      toast.success('User account updated')
      setEditing(null); setLoading(true); await load()
    } catch (error) { toast.error(getApiError(error)) }
    finally { setSaving(false) }
  }
  return <>
    <div className="dashboard-heading"><div><span className="dashboard-eyebrow">ADMINISTRATION</span><h1>User management</h1><p>Manage campus accounts and securely provision maintenance staff.</p></div><button className="btn btn-campus" onClick={() => { setShowCreate(v => !v); setEditing(null) }}><i className="bi bi-person-plus me-2" />Add maintenance staff</button></div>
    {showCreate && <section className="dashboard-panel management-form-panel"><div className="panel-heading"><div><h2>Create maintenance account</h2><p>Accounts created here receive the maintenance role only.</p></div><button className="btn-close" aria-label="Close" onClick={() => setShowCreate(false)} /></div><form onSubmit={saveMaintenance}><div className="management-form-grid"><label className="form-label">Full name<input className="form-control" required minLength="2" maxLength="80" value={form.name} onChange={e => setForm({...form,name:e.target.value})} /></label><label className="form-label">Email address<input className="form-control" type="email" required maxLength="254" value={form.email} onChange={e => setForm({...form,email:e.target.value})} /></label><label className="form-label">Phone (optional)<input className="form-control" maxLength="25" value={form.phone} onChange={e => setForm({...form,phone:e.target.value})} /></label><label className="form-label">Temporary password<input className="form-control" type="password" required minLength="8" maxLength="72" autoComplete="new-password" value={form.password} onChange={e => setForm({...form,password:e.target.value})} /><small className="text-muted">At least 8 characters. Share it securely and ask the staff member to change it after first sign-in.</small></label></div><div className="management-form-actions"><button type="button" className="btn btn-light" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-campus" disabled={saving}>{saving ? 'Creating…' : 'Create account'}</button></div></form></section>}
    {editing && <section className="dashboard-panel management-form-panel"><div className="panel-heading"><div><h2>Edit user account</h2><p>{editing.email}</p></div><button className="btn-close" aria-label="Close" onClick={() => setEditing(null)} /></div><form onSubmit={saveEdit}><div className="management-form-grid"><label className="form-label">Full name<input className="form-control" required minLength="2" maxLength="80" value={editing.name} onChange={e => setEditing({...editing,name:e.target.value})} /></label><label className="form-label">Phone<input className="form-control" maxLength="25" value={editing.phone || ''} onChange={e => setEditing({...editing,phone:e.target.value})} /></label><label className="form-label">Role<select className="form-select" value={editing.role} onChange={e => setEditing({...editing,role:e.target.value})}>{roles.map(role=><option key={role} value={role}>{role}</option>)}</select></label><label className="form-label">Account status<select className="form-select" value={String(editing.isActive)} onChange={e => setEditing({...editing,isActive:e.target.value==='true'})}><option value="true">Active</option><option value="false">Inactive</option></select></label></div><div className="management-form-actions"><button type="button" className="btn btn-light" onClick={() => setEditing(null)}>Cancel</button><button className="btn btn-campus" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button></div></form></section>}
    <section className="dashboard-panel management-list-panel"><div className="management-filters"><input className="form-control" aria-label="Search users" placeholder="Search name or email…" value={filters.search} onChange={e=>filter('search',e.target.value)} /><select className="form-select" aria-label="Filter role" value={filters.role} onChange={e=>filter('role',e.target.value)}><option value="">All roles</option>{roles.map(role=><option key={role}>{role}</option>)}</select><select className="form-select" aria-label="Filter status" value={filters.status} onChange={e=>filter('status',e.target.value)}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select><select className="form-select" aria-label="Sort users" value={filters.sort} onChange={e=>filter('sort',e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="name">Name A–Z</option></select></div>
      {loading ? <div className="issue-state"><span className="spinner-border spinner-border-sm text-warning me-2" />Loading users…</div> : users.length === 0 ? <div className="issue-state issue-empty"><i className="bi bi-people" /><h3>No users found</h3><p>Try changing your search or filters.</p></div> : <div className="table-responsive"><table className="table align-middle issue-table"><thead><tr><th>User</th><th>Role</th><th>Status</th><th>Joined</th><th /></tr></thead><tbody>{users.map(user=><tr key={user._id}><td><strong className="management-user-name">{user.name}</strong><small>{user.email}{user.phone ? ' · '+user.phone : ''}</small></td><td><span className={'role-chip role-'+user.role}>{user.role}</span></td><td><span className={'account-status '+(user.isActive?'account-active':'account-inactive')}>{user.isActive?'Active':'Inactive'}</span></td><td>{new Date(user.createdAt).toLocaleDateString()}</td><td className="text-end"><button className="btn btn-sm btn-light" onClick={()=>{setEditing({...user});setShowCreate(false)}}><i className="bi bi-pencil me-1" />Edit</button></td></tr>)}</tbody></table></div>}
      {!loading && pagination.total > 0 && <div className="issue-pagination"><span>{pagination.total} accounts · Page {pagination.page} of {Math.max(pagination.totalPages,1)}</span><div><button className="btn btn-sm btn-outline-secondary me-2" disabled={!pagination.hasPreviousPage} onClick={()=>filter('page',pagination.previousPage)}>Previous</button><button className="btn btn-sm btn-outline-secondary" disabled={!pagination.hasNextPage} onClick={()=>filter('page',pagination.nextPage)}>Next</button></div></div>}
    </section>
  </>
}
