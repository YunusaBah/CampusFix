import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { getApiError } from '../services/api.js'
import { createIssue, getIssue, listCategories, updateIssue, uploadIssueImage } from '../services/issueService.js'

const empty = { title: '', description: '', category: '', location: '', priority: 'medium' }
export default function IssueFormPage() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const [values, setValues] = useState(empty)
  const [categories, setCategories] = useState([])
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    let active = true
    Promise.all([listCategories(), editing ? getIssue(id) : Promise.resolve(null)])
      .then(([items, issue]) => {
        if (!active) return
        setCategories(items)
        if (issue) {
          if (issue.status !== 'pending') { toast.error('Only pending reports can be edited'); navigate('/app/issues', { replace: true }); return }
          setValues({ title: issue.title, description: issue.description, category: issue.category?._id || issue.category, location: issue.location, priority: issue.priority })
          if (issue.image?.url) setPreview(issue.image.url)
        }
      }).catch((error) => toast.error(getApiError(error))).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [editing, id, navigate])

  const update = (event) => setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
  const selectFile = (event) => {
    const selected = event.target.files?.[0]
    if (!selected) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type) || selected.size > 5 * 1024 * 1024) {
      toast.error('Choose a JPEG, PNG or WebP image no larger than 5 MB')
      event.target.value = ''
      return
    }
    setFile(selected)
    setPreview(URL.createObjectURL(selected))
  }

  const submit = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (values.title.trim().length < 5 || values.title.trim().length > 120) nextErrors.title = 'Title must be 5–120 characters.'
    if (values.description.trim().length < 20 || values.description.trim().length > 5000) nextErrors.description = 'Description must be 20–5,000 characters.'
    if (!values.category) nextErrors.category = 'Choose an issue category.'
    if (values.location.trim().length < 2 || values.location.trim().length > 160) nextErrors.location = 'Location must be 2–160 characters.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setSaving(true)
    try {
      const issue = editing ? await updateIssue(id, values) : await createIssue(values)
      if (file) {
        try { await uploadIssueImage(issue._id, file) }
        catch (error) { toast.error('Report saved, but image upload failed: ' + getApiError(error)) }
      }
      toast.success(editing ? 'Report updated' : 'Your issue has been submitted')
      navigate('/app/issues/' + issue._id)
    } catch (error) { toast.error(getApiError(error)) }
    finally { setSaving(false) }
  }

  if (loading) return <div className="issue-state"><span className="spinner-border spinner-border-sm text-warning me-2" />Loading form…</div>
  return <>
    <div className="dashboard-heading"><div><span className="dashboard-eyebrow">{editing ? 'UPDATE REPORT' : 'NEW CAMPUS REPORT'}</span><h1>{editing ? 'Edit your report' : 'Report a campus issue'}</h1><p>Give the campus team enough detail to understand and address the problem.</p></div><Link to="/app/issues" className="btn btn-light"><i className="bi bi-arrow-left me-2" />My reports</Link></div>
    <section className="dashboard-panel issue-form-panel"><form onSubmit={submit} noValidate><div className="row g-3">
      <div className="col-12"><label className="form-label" htmlFor="issue-title">Issue title</label><input id="issue-title" name="title" className={'form-control ' + (errors.title ? 'is-invalid' : '')} maxLength="120" placeholder="e.g. Broken water tap near the library" value={values.title} onChange={update} />{errors.title && <div className="invalid-feedback">{errors.title}</div>}</div>
      <div className="col-md-6"><label className="form-label" htmlFor="issue-category">Category</label><select id="issue-category" name="category" className={'form-select ' + (errors.category ? 'is-invalid' : '')} value={values.category} onChange={update}><option value="">Select a category</option>{categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}</select>{errors.category && <div className="invalid-feedback">{errors.category}</div>}{!categories.length && <small className="text-muted">No active categories are available yet. Please contact the campus administrator.</small>}</div>
      <div className="col-md-6"><label className="form-label" htmlFor="issue-priority">Priority</label><select id="issue-priority" name="priority" className="form-select" value={values.priority} onChange={update}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></div>
      <div className="col-12"><label className="form-label" htmlFor="issue-location">Campus location</label><input id="issue-location" name="location" className={'form-control ' + (errors.location ? 'is-invalid' : '')} maxLength="160" placeholder="Building, room, block or nearby landmark" value={values.location} onChange={update} />{errors.location && <div className="invalid-feedback">{errors.location}</div>}</div>
      <div className="col-12"><label className="form-label" htmlFor="issue-description">Describe the problem</label><textarea id="issue-description" name="description" rows="6" maxLength="5000" className={'form-control ' + (errors.description ? 'is-invalid' : '')} placeholder="What happened? Where exactly? When did you notice it? Include any details that may help…" value={values.description} onChange={update} />{errors.description && <div className="invalid-feedback">{errors.description}</div>}<small className="text-muted">{values.description.length}/5,000 characters · minimum 20</small></div>
      <div className="col-12"><label className="form-label" htmlFor="issue-image">Photo evidence <span className="text-muted fw-normal">(optional)</span></label><input id="issue-image" type="file" accept="image/jpeg,image/png,image/webp" className="form-control" onChange={selectFile} /><small className="text-muted">JPEG, PNG or WebP · maximum 5 MB.</small>{preview && <div className="issue-image-preview"><img src={preview} alt="Selected issue evidence preview" /><button type="button" className="btn btn-sm btn-light" onClick={() => { setFile(null); setPreview('') }}>Remove photo</button></div>}</div>
    </div><div className="issue-form-actions"><Link to="/app/issues" className="btn btn-light">Cancel</Link><button type="submit" className="btn btn-campus" disabled={saving || !categories.length}>{saving ? <><span className="spinner-border spinner-border-sm me-2" />Saving…</> : <>{editing ? 'Save changes' : 'Submit report'} <i className="bi bi-arrow-right ms-2" /></>}</button></div></form></section>
  </>
}
