import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext.jsx'
import { getApiError } from '../services/api.js'
import { addComment, assignIssue, getAssignmentWorkload, getIssue, listComments, updateIssueStatus } from '../services/issueService.js'
import { StatusBadge } from './IssuesPage.jsx'

const nextStatuses = {
  pending: [{ value: 'under_review', label: 'Move to under review' }, { value: 'rejected', label: 'Reject report' }],
  under_review: [{ value: 'rejected', label: 'Reject report' }],
  assigned: [{ value: 'in_progress', label: 'Mark in progress' }, { value: 'under_review', label: 'Return to review' }],
  in_progress: [{ value: 'resolved', label: 'Mark resolved' }],
  resolved: [],
  rejected: [],
}

const maintenanceStatuses = {
  assigned: [{ value: 'in_progress', label: 'Start work — mark in progress' }],
  in_progress: [{ value: 'resolved', label: 'Complete work — mark resolved' }],
}

export default function IssueDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const isAdmin = user?.role === 'admin'
  const isMaintenance = user?.role === 'maintenance'
  const [issue, setIssue] = useState(null)
  const [comments, setComments] = useState([])
  const [staff, setStaff] = useState([])
  const [selectedStaff, setSelectedStaff] = useState('')
  const [assignmentNote, setAssignmentNote] = useState('')
  const [nextStatus, setNextStatus] = useState('')
  const [workflowNote, setWorkflowNote] = useState('')
  const [workflowBusy, setWorkflowBusy] = useState(false)
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)

  const load = useCallback(async () => {
    const [record, conversation] = await Promise.all([getIssue(id), listComments(id)])
    setIssue(record)
    setComments(conversation)
  }, [id])

  useEffect(() => {
    let active = true
    const requests = [getIssue(id), listComments(id)]
    if (isAdmin) requests.push(getAssignmentWorkload())
    Promise.all(requests).then(([record, conversation, workload]) => {
      if (!active) return
      setIssue(record)
      setComments(conversation)
      if (workload) setStaff(workload)
    }).catch((error) => {
      if (active) { toast.error(getApiError(error)); navigate('/app/issues', { replace: true }) }
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id, isAdmin, navigate])

  const sendComment = async (event) => {
    event.preventDefault()
    if (body.trim().length < 2 || body.trim().length > 2000) return toast.error('Comment must be 2–2,000 characters')
    setSending(true)
    try { await addComment(id, body.trim()); setBody(''); await load(); toast.success('Comment added') }
    catch (error) { toast.error(getApiError(error)) }
    finally { setSending(false) }
  }

  const assign = async (event) => {
    event.preventDefault()
    if (!selectedStaff) return toast.error('Select an active maintenance staff member')
    setWorkflowBusy(true)
    try {
      const updated = await assignIssue(id, selectedStaff, assignmentNote.trim())
      setIssue(updated); setAssignmentNote(''); setSelectedStaff('')
      toast.success('Issue assigned successfully')
    } catch (error) { toast.error(getApiError(error)) }
    finally { setWorkflowBusy(false) }
  }

  const changeStatus = async (event) => {
    event.preventDefault()
    if (!nextStatus) return toast.error('Choose the next workflow status')
    if (nextStatus === 'resolved' && workflowNote.trim().length < 10) return toast.error('A resolution summary of at least 10 characters is required')
    if (nextStatus === 'rejected' && workflowNote.trim().length < 10) return toast.error('A rejection reason of at least 10 characters is required')
    setWorkflowBusy(true)
    try {
      const updated = await updateIssueStatus(id, nextStatus, workflowNote.trim())
      setIssue(updated); setNextStatus(''); setWorkflowNote('')
      toast.success(nextStatus === 'resolved' ? 'Work marked as resolved' : 'Issue status updated')
    } catch (error) { toast.error(getApiError(error)) }
    finally { setWorkflowBusy(false) }
  }

  if (loading || !issue) return <div className="issue-state"><span className="spinner-border spinner-border-sm text-warning me-2" />Loading report…</div>
  const canEdit = user?.role === 'student' && issue.status === 'pending'
  const history = issue.statusHistory || []
  const assignable = ['pending', 'under_review', 'assigned'].includes(issue.status)
  const choices = isMaintenance ? (maintenanceStatuses[issue.status] || []) : (nextStatuses[issue.status] || [])
  const latestAssignment = issue.assignmentHistory?.at(-1)

  return <>
    <div className="dashboard-heading"><div><span className="dashboard-eyebrow">{isMaintenance ? 'ASSIGNED WORK ITEM' : 'REPORT DETAILS'}</span><h1>{issue.title}</h1><p>{issue.ticketNumber} · Submitted {new Date(issue.createdAt).toLocaleString()}</p></div><div className="d-flex gap-2"><Link to="/app/issues" className="btn btn-light"><i className="bi bi-arrow-left me-1" />Back</Link>{canEdit && <Link to={'/app/issues/' + id + '/edit'} className="btn btn-campus"><i className="bi bi-pencil me-1" />Edit</Link>}</div></div>
    <div className="issue-detail-grid"><div className="issue-detail-main">
      {isAdmin && <section className="dashboard-panel admin-workflow-panel"><div className="panel-heading"><div><h2>Administrative controls</h2><p>Assign the report and manage its official workflow status.</p></div><span className="panel-count">Administrator</span></div>
        {assignable && <form className="admin-action-form" onSubmit={assign}><div className="admin-action-title"><i className="bi bi-person-gear" /> Assign maintenance staff</div><div className="admin-action-fields"><select className="form-select" aria-label="Select maintenance staff" value={selectedStaff} onChange={(event) => setSelectedStaff(event.target.value)}><option value="">Choose active staff member…</option>{staff.map((entry) => <option key={entry.staff._id} value={entry.staff._id}>{entry.staff.name} — {entry.activeIssues} open issue(s)</option>)}</select><input className="form-control" aria-label="Assignment note" maxLength="500" placeholder="Optional assignment instructions" value={assignmentNote} onChange={(event) => setAssignmentNote(event.target.value)} /><button className="btn btn-campus" disabled={workflowBusy || !staff.length}>{workflowBusy ? 'Saving…' : issue.status === 'assigned' ? 'Reassign issue' : 'Assign issue'}</button></div>{!staff.length && <small className="text-muted">No active maintenance accounts are available yet.</small>}</form>}
        {choices.length > 0 && <form className="admin-action-form" onSubmit={changeStatus}><div className="admin-action-title"><i className="bi bi-arrow-repeat" /> Update workflow status</div><div className="admin-action-fields"><select className="form-select" aria-label="Next issue status" value={nextStatus} onChange={(event) => setNextStatus(event.target.value)}><option value="">Choose next status…</option>{choices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}</select><textarea className="form-control" aria-label="Workflow note" rows="2" maxLength="1000" placeholder="Explain the decision. Required for resolution or rejection (minimum 10 characters)." value={workflowNote} onChange={(event) => setWorkflowNote(event.target.value)} /><button className="btn btn-outline-dark" disabled={workflowBusy || !nextStatus}>{workflowBusy ? 'Updating…' : 'Update status'}</button></div></form>}
        {issue.status === 'resolved' || issue.status === 'rejected' ? <div className="alert alert-light mb-0 small">This report is in a terminal state. Its workflow cannot be changed.</div> : null}
      </section>}

      {isMaintenance && <section className="dashboard-panel admin-workflow-panel maintenance-workflow-panel">
        <div className="panel-heading"><div><h2>Work progress</h2><p>Update the status of this issue assigned to you.</p></div><span className="panel-count">Maintenance staff</span></div>
        {latestAssignment?.note && <div className="maintenance-assignment-note"><strong><i className="bi bi-clipboard2-check me-2" />Instructions from administration</strong><p>{latestAssignment.note}</p></div>}
        {choices.length > 0
          ? <form className="admin-action-form" onSubmit={changeStatus}>
            <div className="admin-action-title"><i className="bi bi-tools" /> {issue.status === 'assigned' ? 'Begin the assigned task' : 'Record completed work'}</div>
            <div className="admin-action-fields maintenance-action-fields">
              <select className="form-select" aria-label="Next work status" value={nextStatus} onChange={(event) => setNextStatus(event.target.value)}>
                <option value="">Choose work action…</option>
                {choices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
              </select>
              {nextStatus === 'resolved' && <textarea className="form-control" aria-label="Resolution summary" rows="3" maxLength="1000" placeholder="Describe the work completed and the outcome (at least 10 characters)." value={workflowNote} onChange={(event) => setWorkflowNote(event.target.value)} />}
              <button className="btn btn-campus" disabled={workflowBusy || !nextStatus || (nextStatus === 'resolved' && workflowNote.trim().length < 10)}>{workflowBusy ? 'Updating…' : nextStatus === 'resolved' ? 'Submit resolution' : 'Start work'}</button>
            </div>
            {nextStatus === 'resolved' && <small className="text-muted">A resolution summary is required and will be included in the issue history.</small>}
          </form>
          : <div className="alert alert-light mb-0 small">{issue.status === 'resolved' ? 'This issue has been marked as resolved. No further work actions are available.' : 'No work action is available for this issue in its current status.'}</div>}
      </section>}

      <section className="dashboard-panel issue-detail-card"><div className="issue-detail-status"><StatusBadge status={issue.status} /><span className={'priority-chip priority-' + issue.priority}>{issue.priority} priority</span></div><h2>Problem description</h2><p className="issue-description">{issue.description}</p>
        <div className="issue-facts"><div><span>Category</span><strong>{issue.category?.name || '—'}</strong></div><div><span>Location</span><strong>{issue.location}</strong></div><div><span>Reported by</span><strong>{issue.reportedBy?.name || '—'}</strong></div><div><span>Assigned to</span><strong>{issue.assignedTo?.name || 'Awaiting assignment'}</strong></div></div>
        {issue.image?.url && <div className="issue-detail-image"><h3>Photo evidence</h3><a href={issue.image.url} target="_blank" rel="noreferrer"><img src={issue.image.url} alt="Evidence submitted with this report" /></a></div>}
        {issue.resolution?.summary && <div className="issue-outcome"><strong><i className="bi bi-check-circle me-2" />Resolution</strong><p>{issue.resolution.summary}</p></div>}
        {issue.rejection?.reason && <div className="issue-outcome issue-outcome-rejected"><strong><i className="bi bi-info-circle me-2" />Reason for rejection</strong><p>{issue.rejection.reason}</p></div>}
      </section>
      <section className="dashboard-panel issue-comments"><div className="panel-heading"><div><h2>Conversation</h2><p>Updates and messages about this report</p></div><span className="panel-count">{comments.length} messages</span></div>
        {comments.length ? <div className="comment-list">{comments.map((comment) => <article className="comment-item" key={comment._id}><div className="comment-avatar">{(comment.author?.name || 'U').charAt(0).toUpperCase()}</div><div><div className="comment-meta"><strong>{comment.author?.name || 'CampusFix user'}</strong><span>{comment.author?.role || 'user'} · {new Date(comment.createdAt).toLocaleString()}</span></div><p>{comment.body}</p></div></article>)}</div> : <p className="text-muted small py-3">No messages yet. Add a message if you need to clarify something.</p>}
        <form className="comment-form" onSubmit={sendComment}><label className="form-label" htmlFor="comment-body">Add a message</label><textarea id="comment-body" className="form-control" rows="3" maxLength="2000" value={body} onChange={(event) => setBody(event.target.value)} placeholder="Write a question or provide more information…" /><button className="btn btn-campus mt-2" disabled={sending || body.trim().length < 2}>{sending ? 'Sending…' : 'Send message'} <i className="bi bi-send ms-1" /></button></form>
      </section>
    </div><aside className="dashboard-panel issue-timeline"><h2>Progress history</h2><p>Changes recorded for this report</p><div className="timeline-list">{history.map((item, index) => <div className="timeline-item" key={(item._id || item.status) + '-' + index}><span className="timeline-dot" /><div><strong>{item.status.replaceAll('_', ' ')}</strong><small>{new Date(item.changedAt || issue.updatedAt).toLocaleString()}</small>{item.note && <p>{item.note}</p>}</div></div>)}</div></aside></div>
  </>
}
