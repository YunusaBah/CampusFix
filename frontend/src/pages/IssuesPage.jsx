import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext.jsx'
import { getApiError } from '../services/api.js'
import { deleteIssue, listIssues } from '../services/issueService.js'

const labels = { pending: 'Pending', under_review: 'Under review', assigned: 'Assigned', in_progress: 'In progress', resolved: 'Resolved', rejected: 'Rejected' }
const statusClass = { pending: 'status-pending', under_review: 'status-review', assigned: 'status-assigned', in_progress: 'status-progress', resolved: 'status-resolved', rejected: 'status-rejected' }
const priorities = ['low', 'medium', 'high', 'urgent']

export function StatusBadge({ status }) {
  return <span className={'issue-status ' + (statusClass[status] || '')}>{labels[status] || status}</span>
}

export default function IssuesPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const isMaintenance = user?.role === 'maintenance'
  const [issues, setIssues] = useState([])
  const [pagination, setPagination] = useState({})
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', page: 1, limit: 10 })
  const [loading, setLoading] = useState(true)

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
    try {
      await deleteIssue(issue._id)
      toast.success('Report deleted')
      setFilters((current) => ({ ...current }))
      const result = await listIssues(filters)
      setIssues(result.issues); setPagination(result.pagination)
    } catch (error) { toast.error(getApiError(error)) }
  }

  const heading = isAdmin ? 'Campus issue queue' : isMaintenance ? 'Assigned work' : 'My reports'
  const description = isAdmin
    ? 'Review reports from across the university, assign maintenance staff and monitor resolution.'
    : isMaintenance ? 'Review issues assigned to you and keep their progress up to date.' : 'Submit campus problems and follow every update until resolution.'

  return <>
    <div className="dashboard-heading issue-page-heading"><div><span className="dashboard-eyebrow">{isAdmin ? 'ADMINISTRATION' : isMaintenance ? 'MAINTENANCE WORKSPACE' : 'ISSUE MANAGEMENT'}</span><h1>{heading}</h1><p>{description}</p></div>{!isAdmin && !isMaintenance && <Link className="btn btn-campus" to="/app/issues/new"><i className="bi bi-plus-lg me-2" />Report an issue</Link>}</div>
    <section className="dashboard-panel issue-list-panel">
      <div className="issue-filters">
        <div className="issue-search"><i className="bi bi-search" /><input aria-label="Search reports" className="form-control" placeholder="Search ticket, title or location…" value={filters.search} onChange={(event) => changeFilter('search', event.target.value)} /></div>
        <select className="form-select" aria-label="Filter by status" value={filters.status} onChange={(event) => changeFilter('status', event.target.value)}><option value="">All statuses</option>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        <select className="form-select" aria-label="Filter by priority" value={filters.priority} onChange={(event) => changeFilter('priority', event.target.value)}><option value="">All priorities</option>{priorities.map((value) => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</select>
        <button className="btn btn-outline-secondary" onClick={() => changeFilter('search', filters.search)}><i className="bi bi-arrow-clockwise me-1" />Refresh</button>
      </div>
      {loading ? <div className="issue-state"><span className="spinner-border spinner-border-sm text-warning me-2" />Loading reports…</div> : issues.length === 0 ? <div className="issue-state issue-empty"><i className="bi bi-clipboard2-x" /><h3>No reports found</h3><p>There are no issues matching these filters.</p>{!isAdmin && !isMaintenance && <Link to="/app/issues/new" className="btn btn-campus">Report an issue</Link>}</div> :
        <div className="table-responsive"><table className="table align-middle issue-table"><thead><tr><th>Report</th>{(isAdmin || isMaintenance) && <th>Reported by</th>}<th>Category</th><th>Priority</th><th>Status</th>{isAdmin && <th>Assigned to</th>}<th>Submitted</th><th /></tr></thead><tbody>{issues.map((issue) => <tr key={issue._id}><td><Link className="issue-title-link" to={'/app/issues/' + issue._id}>{issue.title}</Link><small>{issue.ticketNumber} · {issue.location}</small></td>{(isAdmin || isMaintenance) && <td>{issue.reportedBy?.name || '—'}</td>}<td>{issue.category?.name || '—'}</td><td><span className={'priority-chip priority-' + issue.priority}>{issue.priority}</span></td><td><StatusBadge status={issue.status} /></td>{isAdmin && <td>{issue.assignedTo?.name || <span className="text-muted">Unassigned</span>}</td>}<td>{new Date(issue.createdAt).toLocaleDateString()}</td><td className="text-end text-nowrap"><Link className="btn btn-sm btn-light" aria-label="View report" to={'/app/issues/' + issue._id}><i className="bi bi-arrow-up-right" /></Link>{user?.role === 'student' && issue.status === 'pending' && <button className="btn btn-sm btn-light text-danger ms-1" aria-label="Delete report" onClick={() => remove(issue)}><i className="bi bi-trash" /></button>}</td></tr>)}</tbody></table></div>}
      {!loading && pagination.total > 0 && <div className="issue-pagination"><span>Showing page {pagination.page} of {Math.max(pagination.totalPages, 1)} · {pagination.total} reports</span><div><button className="btn btn-sm btn-outline-secondary me-2" disabled={!pagination.hasPreviousPage} onClick={() => changeFilter('page', pagination.previousPage)}>Previous</button><button className="btn btn-sm btn-outline-secondary" disabled={!pagination.hasNextPage} onClick={() => changeFilter('page', pagination.nextPage)}>Next</button></div></div>}
    </section>
  </>
}
