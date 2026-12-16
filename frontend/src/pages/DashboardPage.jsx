import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext.jsx'
import { fetchDashboard } from '../services/dashboardService.js'
import { getApiError } from '../services/api.js'

const statusLabels = { pending: 'Pending', under_review: 'Under review', assigned: 'Assigned', in_progress: 'In progress', resolved: 'Resolved', rejected: 'Rejected' }
const statusClasses = { pending: 'status-pending', under_review: 'status-review', assigned: 'status-assigned', in_progress: 'status-progress', resolved: 'status-resolved', rejected: 'status-rejected' }
function MetricCard({ label, value, icon, tone, helper }) {
  return <article className="metric-card"><div className={'metric-icon ' + tone}><i className={'bi ' + icon} /></div><div className="metric-label">{label}</div><div className="metric-value">{value ?? 0}</div>{helper && <div className="metric-helper">{helper}</div>}</article>
}
function RecentIssues({ issues = [], emptyTitle = 'No reports yet', emptyDescription = 'Start by reporting a campus issue that needs attention.', showReportAction = true }) {
  if (!issues.length) return <div className="dashboard-empty"><span className="empty-icon"><i className="bi bi-inbox" /></span><strong>{emptyTitle}</strong><p>{emptyDescription}</p>{showReportAction && <Link className="btn btn-campus btn-sm mt-2" to="/app/issues/new">Report an issue</Link>}</div>
  return <div className="recent-issues-list">{issues.map((issue) => <article className="recent-issue-row" key={issue._id}><div className="issue-row-icon"><i className="bi bi-wrench-adjustable-circle" /></div><div className="issue-row-main"><strong>{issue.title}</strong><span>{issue.ticketNumber} <span className="row-dot">·</span> {issue.location || 'Location not provided'}</span></div><span className={'issue-status ' + (statusClasses[issue.status] || '')}>{statusLabels[issue.status] || issue.status}</span><Link className="recent-issue-open" aria-label="View report" to={'/app/issues/' + issue._id}><i className="bi bi-arrow-up-right" /></Link></article>)}</div>
}
function StudentDashboard({ dashboard }) {
  const statuses = dashboard.statusCounts || {}
  return <>
    <div className="dashboard-heading"><div><span className="dashboard-eyebrow">STUDENT WORKSPACE</span><h1>Your campus reports</h1><p>Track the issues you have reported and see how they are progressing.</p></div><Link className="btn btn-campus" to="/app/issues/new"><i className="bi bi-plus-lg me-2" />Report an issue</Link></div>
    <section className="metrics-grid" aria-label="Your report statistics"><MetricCard label="Total reports" value={dashboard.totals?.issues} icon="bi-clipboard-data" tone="metric-orange" helper="Reports submitted by you" /><MetricCard label="Pending" value={statuses.pending} icon="bi-hourglass-split" tone="metric-amber" /><MetricCard label="In progress" value={statuses.in_progress} icon="bi-tools" tone="metric-blue" /><MetricCard label="Resolved" value={statuses.resolved} icon="bi-check2-circle" tone="metric-green" /></section>
    <section className="dashboard-panel"><div className="panel-heading"><div><h2>Recent reports</h2><p>Your five latest submissions</p></div><Link to="/app/issues" className="panel-count">View all reports <i className="bi bi-arrow-right ms-1" /></Link></div><RecentIssues issues={dashboard.recentIssues} /></section>
  </>
}
function AdminDashboard({ dashboard }) {
  const statuses = dashboard.statusCounts || {}; const priorities = dashboard.priorityCounts || {}
  return <>
    <div className="dashboard-heading"><div><span className="dashboard-eyebrow">ADMINISTRATION</span><h1>Campus overview</h1><p>Monitor reported issues, review workload and keep campus operations moving.</p></div><span className="dashboard-date"><i className="bi bi-activity" /> Live summary</span></div>
    <section className="metrics-grid" aria-label="Campus statistics"><MetricCard label="Total issues" value={dashboard.totals?.issues} icon="bi-clipboard-data" tone="metric-orange" helper="Across all campus reports" /><MetricCard label="Awaiting review" value={statuses.pending} icon="bi-hourglass-split" tone="metric-amber" /><MetricCard label="In progress" value={statuses.in_progress} icon="bi-tools" tone="metric-blue" /><MetricCard label="Resolved" value={statuses.resolved} icon="bi-check2-circle" tone="metric-green" /></section>
    <div className="dashboard-two-column"><section className="dashboard-panel"><div className="panel-heading"><div><h2>Issue status</h2><p>Distribution by workflow stage</p></div></div><div className="status-breakdown">{Object.entries(statusLabels).map(([key, label]) => <div className="breakdown-row" key={key}><span>{label}</span><div className="breakdown-track"><span className={statusClasses[key]} style={{ width: (dashboard.totals?.issues ? (statuses[key] / dashboard.totals.issues) * 100 : 0) + '%' }} /></div><strong>{statuses[key] || 0}</strong></div>)}</div></section><section className="dashboard-panel"><div className="panel-heading"><div><h2>Operations</h2><p>Maintenance team overview</p></div></div><div className="operations-stat"><span className="operations-icon"><i className="bi bi-people-fill" /></span><div><strong>{dashboard.maintenance?.activeStaff || 0}</strong><span>Active maintenance staff</span></div></div><div className="operations-stat"><span className="operations-icon operations-icon-blue"><i className="bi bi-tools" /></span><div><strong>{dashboard.maintenance?.openIssues || 0}</strong><span>Open assigned issues</span></div></div><div className="priority-summary"><span>Priority overview</span><div>{['urgent', 'high', 'medium', 'low'].map((key) => <span className={'priority-chip priority-' + key} key={key}>{key} <b>{priorities[key] || 0}</b></span>)}</div></div></section></div>
    <section className="dashboard-panel"><div className="panel-heading"><div><h2>Recently reported issues</h2><p>Latest activity across the campus</p></div></div><RecentIssues issues={dashboard.recentIssues} emptyTitle="No campus reports yet" emptyDescription="Newly submitted issues will appear here." showReportAction={false} /></section>
  </>
}
function MaintenanceDashboard({ dashboard }) {
  const workload = dashboard.workload || {}
  const hasOpenWork = (workload.open || 0) > 0
  return <>
    <div className="dashboard-heading"><div><span className="dashboard-eyebrow">MAINTENANCE WORKSPACE</span><h1>Your assigned work</h1><p>Review your workload, update progress and record completed repairs or services.</p></div><Link className="btn btn-campus" to="/app/issues"><i className="bi bi-clipboard2-check me-2" />View assigned work</Link></div>
    <section className="metrics-grid" aria-label="Maintenance workload"><MetricCard label="Open workload" value={workload.open} icon="bi-clipboard2-check" tone="metric-orange" helper="Assigned and in progress" /><MetricCard label="Assigned" value={workload.assigned} icon="bi-inbox" tone="metric-amber" helper="Waiting for work to start" /><MetricCard label="In progress" value={workload.inProgress} icon="bi-tools" tone="metric-blue" helper="Currently being handled" /><MetricCard label="Resolved" value={workload.resolved} icon="bi-check2-circle" tone="metric-green" helper="Completed by you" /></section>
    <section className="dashboard-panel"><div className="panel-heading"><div><h2>Recent assigned issues</h2><p>Your latest assigned work items</p></div><Link to="/app/issues" className="panel-count">Open work queue <i className="bi bi-arrow-right ms-1" /></Link></div><RecentIssues issues={dashboard.recentIssues} emptyTitle="No assigned issues" emptyDescription="When an administrator assigns an issue to you, it will appear here." showReportAction={false} /></section>
    <section className="dashboard-panel maintenance-guidance-panel"><div className="panel-heading"><div><h2>Work process</h2><p>Follow these steps to keep issue records accurate.</p></div><span className="panel-count">{hasOpenWork ? 'Work awaiting action' : 'You are up to date'}</span></div><div className="maintenance-guidance-steps"><div><span>01</span><strong>Review assignment</strong><p>Open an assigned issue and read its location, description and administrator instructions.</p></div><div><span>02</span><strong>Start the task</strong><p>Change its status to In progress when you begin working on it.</p></div><div><span>03</span><strong>Record resolution</strong><p>When complete, submit a clear resolution summary of at least 10 characters.</p></div></div></section>
  </>
}
export default function DashboardPage() {
  const { user } = useAuth()
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const loadDashboard = useCallback(async () => {
    setLoading(true); setError('')
    try { setDashboard(await fetchDashboard()) }
    catch (requestError) { const message = getApiError(requestError); setError(message); toast.error(message) }
    finally { setLoading(false) }
  }, [])
  useEffect(() => {
    let active = true
    fetchDashboard().then((data) => { if (active) setDashboard(data) }).catch((requestError) => { if (active) { const message = getApiError(requestError); setError(message); toast.error(message) } }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  if (loading) return <div className="dashboard-loading"><span className="spinner-border text-warning" role="status" /><span>Loading your dashboard…</span></div>
  if (error) return <section className="dashboard-error"><span className="error-icon"><i className="bi bi-cloud-slash" /></span><h2>We couldn't load your dashboard</h2><p>{error}</p><button className="btn btn-campus px-4" onClick={loadDashboard}><i className="bi bi-arrow-clockwise me-2" />Try again</button></section>
  if (!dashboard || dashboard.role !== user?.role) return <section className="dashboard-error"><h2>Dashboard data unavailable</h2><p>Please refresh the page or sign in again.</p><button className="btn btn-campus px-4" onClick={loadDashboard}>Refresh dashboard</button></section>
  if (user.role === 'admin') return <AdminDashboard dashboard={dashboard} />
  if (user.role === 'maintenance') return <MaintenanceDashboard dashboard={dashboard} />
  return <StudentDashboard dashboard={dashboard} />
}
