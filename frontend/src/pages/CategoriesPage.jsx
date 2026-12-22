/** Administrator category workspace: create and edit categories in a focused dialog. */
import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { getApiError } from '../services/api.js'
import { createCategory, deactivateCategory, listCategories, updateCategory } from '../services/categoryService.js'

const empty = { name: '', description: '', color: '#64748b', icon: 'tag', sortOrder: 0 }

export default function CategoriesPage() {
  const [categories, setCategories] = useState([])
  const [filters, setFilters] = useState({ search: '', status: 'all', sort: 'custom' })
  const [form, setForm] = useState(empty)
  const [editing, setEditing] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      setCategories(await listCategories(filters))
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

  const changeFilters = (next) => {
    setLoading(true)
    setFilters(next)
  }

  const closeModal = (force = false) => {
    if (saving && !force) return
    setModalOpen(false)
    setEditing(null)
    setForm(empty)
  }

  const openCreate = () => {
    setEditing(null)
    setForm(empty)
    setModalOpen(true)
  }

  const edit = (category) => {
    setEditing(category)
    setForm({
      name: category.name,
      description: category.description || '',
      color: category.color || '#64748b',
      icon: category.icon || 'tag',
      sortOrder: category.sortOrder ?? 0,
    })
    setModalOpen(true)
  }

  const submit = async (event) => {
    event.preventDefault()
    if (form.name.trim().length < 2) return toast.error('Category name must contain at least 2 characters')
    setSaving(true)
    try {
      const payload = { ...form, name: form.name.trim(), sortOrder: Number(form.sortOrder) }
      if (editing) await updateCategory(editing._id, payload)
      else await createCategory(payload)
      toast.success(editing ? 'Category updated' : 'Category created')
      closeModal(true)
      await load()
    } catch (error) {
      toast.error(getApiError(error))
    } finally {
      setSaving(false)
    }
  }

  const toggle = async (category) => {
    try {
      if (category.isActive) await deactivateCategory(category._id)
      else await updateCategory(category._id, { isActive: true })
      toast.success('Category status updated')
      await load()
    } catch (error) {
      toast.error(getApiError(error))
    }
  }

  return (
    <>
      <div className="dashboard-heading admin-page-heading">
        <div><span className="dashboard-eyebrow">ADMINISTRATION</span><h1>Category management</h1></div>
        <button type="button" className="btn btn-campus admin-create-button" onClick={openCreate}>
          <i className="bi bi-plus-lg me-2" />Create a category
        </button>
      </div>

      <section className="dashboard-panel admin-management-panel">
        <div className="panel-heading"><div><h2>Issue categories</h2></div></div>
        <div className="admin-management-filters">
          <input className="form-control" aria-label="Search categories" placeholder="Search categories…" value={filters.search} onChange={e => changeFilters({ ...filters, search: e.target.value })} />
          <select className="form-select" aria-label="Category status" value={filters.status} onChange={e => changeFilters({ ...filters, status: e.target.value })}>
            <option value="all">All categories</option><option value="active">Active</option><option value="inactive">Inactive</option>
          </select>
          <select className="form-select" aria-label="Category sorting" value={filters.sort} onChange={e => changeFilters({ ...filters, sort: e.target.value })}>
            <option value="custom">Display order</option><option value="name">Name</option><option value="newest">Newest</option><option value="oldest">Oldest</option>
          </select>
        </div>
        {loading ? <div className="issue-state">Loading categories…</div> : !categories.length ? <div className="issue-state">No categories found.</div> : (
          <div className="table-responsive"><table className="table align-middle">
            <thead><tr><th>Category</th><th>Description</th><th>Order</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>{categories.map(category => (
              <tr key={category._id}>
                <td><span className="category-color-dot" style={{ backgroundColor: category.color }} /><strong>{category.name}</strong><small className="d-block text-muted">{category.icon}</small></td>
                <td>{category.description || '—'}</td><td>{category.sortOrder}</td>
                <td><span className={'badge ' + (category.isActive ? 'text-bg-success' : 'text-bg-secondary')}>{category.isActive ? 'Active' : 'Inactive'}</span></td>
                <td className="text-nowrap"><button className="btn btn-sm btn-outline-secondary me-1" onClick={() => edit(category)}>Edit</button><button className="btn btn-sm btn-outline-danger" onClick={() => toggle(category)}>{category.isActive ? 'Deactivate' : 'Activate'}</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>

      {modalOpen && (
        <div className="admin-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) closeModal() }}>
          <section className="admin-modal-card" role="dialog" aria-modal="true" aria-labelledby="category-modal-title">
            <div className="admin-modal-heading">
              <div><span className="dashboard-eyebrow">CATEGORY DETAILS</span><h2 id="category-modal-title">{editing ? 'Edit category' : 'Create a category'}</h2></div>
              <button type="button" className="admin-modal-close" aria-label="Close dialog" onClick={closeModal}><i className="bi bi-x-lg" /></button>
            </div>
            <form className="admin-management-form category-form" onSubmit={submit}>
              <label>Name<input className="form-control" required minLength="2" maxLength="60" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
              <label>Description<input className="form-control" maxLength="300" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
              <label>Colour<input className="form-control form-control-color" type="color" value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} /></label>
              <label>Icon name<input className="form-control" maxLength="50" value={form.icon} onChange={e => setForm({ ...form, icon: e.target.value })} /></label>
              <label>Display order<input className="form-control" type="number" min="0" max="10000" value={form.sortOrder} onChange={e => setForm({ ...form, sortOrder: e.target.value })} /></label>
              <div className="admin-modal-actions">
                <button type="button" className="btn btn-light" onClick={closeModal} disabled={saving}>Cancel</button>
                <button className="btn btn-campus" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create category'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  )
}
