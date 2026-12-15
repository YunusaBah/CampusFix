import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { getApiError } from '../services/api.js'
import { deleteIssue, listIssues } from '../services/issueService.js'

const labels = { pending: 'Pending', under_review: 'Under review', assigned: 'Assigned', in_progress: 'In progress', resolved: 'Resolved', rejected: 'Rejected' }
const priorities = ['low', 'medium', 'high', 'urgent']

export function StatusBadge({ status }) {
  return <span className={'issue-status status-' + status}>{labels[status] || status}</span>
}

export default function IssuesPage() {
  const [issues, setIssues] = useState([])
  const [pagination, setPagination] = useState({})
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', page: 1, limit: 10 })
  const [loading, setLoading] = useState(true)

  const load = useCallback(async (params = filters) => {
    setLoading(true)
    try {
      const result = await listIssues(Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '')))
      setIssues(result.issues)
      setPagination(result.pagination)
    } catch (error) { toast.error(getApiError(error)) }
    finally { setLoading(false) }
  }, [filters])

  useEffect(() => {
    let active = true
    const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ''))
    listIssues(params).then((result) => {
      if (!active) return
      setIssues(result.issues)
      setPagination(result.pagination)
    }).catch((error) => { if (active) toast.error(getApiError(error)) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [filters])

  const changeFilter = (key, value) => {
    setLoading(true)
    setFilters((current) => ({ ...current, [key]: value, page: 1 }))
  }
  const remove = async (issue) => {
    if (!window.confirm('Delete report ' + issue.ticketNumber + '? This cannot be undone.')) return
    try { await deleteIssue(issue._id); toast.success('Report deleted'); load() }
    catch (error) { toast.error(getApiError(error)) }
  }

  return <>
    <div className="dashboard-heading issue-page-heading"><div><span className="dashboard-eyebrow">ISSUE MANAGEMENT</span><h1>My reports</h1><p>Submit campus problems and follow every update until resolution.</p></div><Link className="btn btn-campus" to="/app/issues/new"><i className="bi bi-plus-lg me-2" />Report an issue</Link></div>
    <section className="dashboard-panel issue-list-panel">
      <div className="issue-filters">
        <div className="issue-search"><i className="bi bi-search" /><input aria-label="Search reports" className="form-control" placeholder="Search ticket, title or location…" value={filters.search} onChange={(event) => changeFilter('search', event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') load({ ...filters, page: 1 }) }} /></div>
        <select className="form-select" aria-label="Filter by status" value={filters.status} onChange={(event) => changeFilter('status', event.target.value)}><option value="">All statuses</option>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        <select className="form-select" aria-label="Filter by priority" value={filters.priority} onChange={(event) => changeFilter('priority', event.target.value)}><option value="">All priorities</option>{priorities.map((value) => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</select>
        <button className="btn btn-outline-secondary" onClick={() => load({ ...filters, page: 1 })}><i className="bi bi-search me-1" />Search</button>
      </div>
      {loading ? <div className="issue-state"><span className="spinner-border spinner-border-sm text-warning me-2" />Loading reports…</div> : issues.length === 0 ? <div className="issue-state issue-empty"><i className="bi bi-clipboard2-x" /><h3>No reports found</h3><p>Try changing your filters or submit your first campus issue.</p><Link to="/app/issues/new" className="btn btn-campus">Report an issue</Link></div> :
        <div className="table-responsive"><table className="table align-middle issue-table"><thead><tr><th>Report</th><th>Category</th><th>Priority</th><th>Status</th><th>Submitted</th><th /></tr></thead><tbody>{issues.map((issue) => <tr key={issue._id}><td><Link className="issue-title-link" to={'/app/issues/' + issue._id}>{issue.title}</Link><small>{issue.ticketNumber} · {issue.location}</small></td><td>{issue.category?.name || '—'}</td><td><span className={'priority-chip priority-' + issue.priority}>{issue.priority}</span></td><td><StatusBadge status={issue.status} /></td><td>{new Date(issue.createdAt).toLocaleDateString()}</td><td className="text-end text-nowrap"><Link className="btn btn-sm btn-light" aria-label="View report" to={'/app/issues/' + issue._id}><i className="bi bi-arrow-up-right" /></Link>{issue.status === 'pending' && <button className="btn btn-sm btn-light text-danger ms-1" aria-label="Delete report" onClick={() => remove(issue)}><i className="bi bi-trash" /></button>}</td></tr>)}</tbody></table></div>}
      {!loading && pagination.total > 0 && <div className="issue-pagination"><span>Showing page {pagination.page} of {Math.max(pagination.totalPages, 1)} · {pagination.total} reports</span><div><button className="btn btn-sm btn-outline-secondary me-2" disabled={!pagination.hasPreviousPage} onClick={() => changeFilter('page', pagination.previousPage)}>Previous</button><button className="btn btn-sm btn-outline-secondary" disabled={!pagination.hasNextPage} onClick={() => changeFilter('page', pagination.nextPage)}>Next</button></div></div>}
    </section>
  </>
}
