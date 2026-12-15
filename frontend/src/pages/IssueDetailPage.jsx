import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext.jsx'
import { getApiError } from '../services/api.js'
import { addComment, getIssue, listComments } from '../services/issueService.js'
import { StatusBadge } from './IssuesPage.jsx'

export default function IssueDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [issue, setIssue] = useState(null)
  const [comments, setComments] = useState([])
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
    Promise.all([getIssue(id), listComments(id)]).then(([record, conversation]) => {
      if (!active) return
      setIssue(record)
      setComments(conversation)
    }).catch((error) => {
      if (active) { toast.error(getApiError(error)); navigate('/app/issues', { replace: true }) }
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id, navigate])

  const sendComment = async (event) => {
    event.preventDefault()
    if (body.trim().length < 2 || body.trim().length > 2000) return toast.error('Comment must be 2–2,000 characters')
    setSending(true)
    try { await addComment(id, body.trim()); setBody(''); await load(); toast.success('Comment added') }
    catch (error) { toast.error(getApiError(error)) }
    finally { setSending(false) }
  }

  if (loading || !issue) return <div className="issue-state"><span className="spinner-border spinner-border-sm text-warning me-2" />Loading report…</div>
  const canEdit = user?.role === 'student' && issue.status === 'pending'
  const history = issue.statusHistory || []
  return <>
    <div className="dashboard-heading"><div><span className="dashboard-eyebrow">REPORT DETAILS</span><h1>{issue.title}</h1><p>{issue.ticketNumber} · Submitted {new Date(issue.createdAt).toLocaleString()}</p></div><div className="d-flex gap-2"><Link to="/app/issues" className="btn btn-light"><i className="bi bi-arrow-left me-1" />Back</Link>{canEdit && <Link to={'/app/issues/' + id + '/edit'} className="btn btn-campus"><i className="bi bi-pencil me-1" />Edit</Link>}</div></div>
    <div className="issue-detail-grid"><div className="issue-detail-main">
      <section className="dashboard-panel issue-detail-card"><div className="issue-detail-status"><StatusBadge status={issue.status} /><span className={'priority-chip priority-' + issue.priority}>{issue.priority} priority</span></div><h2>Problem description</h2><p className="issue-description">{issue.description}</p>
        <div className="issue-facts"><div><span>Category</span><strong>{issue.category?.name || '—'}</strong></div><div><span>Location</span><strong>{issue.location}</strong></div><div><span>Assigned to</span><strong>{issue.assignedTo?.name || 'Awaiting assignment'}</strong></div></div>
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
