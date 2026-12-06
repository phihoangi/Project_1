import {
  formatDateTimeVn,
  TICKET_CATEGORY_LABELS,
  TICKET_PRIORITY_META,
  TICKET_STATUS_META,
} from '../api/tickets'

export default function TicketCard({ ticket, active = false, showResident = false, onClick }) {
  const statusMeta = TICKET_STATUS_META[ticket.status] || TICKET_STATUS_META.new
  const prioMeta = TICKET_PRIORITY_META[ticket.priority] || TICKET_PRIORITY_META.normal

  return (
    <button
      type="button"
      className={`ticket-card priority-${ticket.priority} ${active ? 'active' : ''}`}
      onClick={onClick}
    >
      <div className="ticket-card-top">
        <span className="ticket-card-title">
          #{ticket.id} · {ticket.title}
        </span>
        <span className={`status-badge ${statusMeta.cls}`}>{statusMeta.label}</span>
      </div>

      <div className="ticket-card-meta">
        <span className={`priority-badge ${prioMeta.cls}`}>
          <span className="priority-dot" />
          {prioMeta.label}
        </span>
        <span className="status-badge badge-neutral" style={{ fontSize: '11px', padding: '2px 8px' }}>
          {TICKET_CATEGORY_LABELS[ticket.category] || ticket.category}
        </span>
        <span className="tabular-nums">{ticket.apartment_code}</span>
        <span>· {ticket.zone}</span>
        {showResident && ticket.resident_name && <span>· {ticket.resident_name}</span>}
      </div>

      <div className="ticket-card-foot tabular-nums">
        <span>{ticket.location}</span>
        <span>
          {ticket.attachment_count > 0 && `📎 ${ticket.attachment_count} · `}
          {formatDateTimeVn(ticket.created_at)}
        </span>
      </div>
    </button>
  )
}
