import { useState } from 'react'

import { Link, useRouter } from '../context/RouterContext'
import { BotIcon } from './Icons'
import RegulationsChatPanel from './RegulationsChatPanel'

export default function ChatWidget() {
  const { pathname } = useRouter()
  const [open, setOpen] = useState(false)

  // Không hiện nút nổi khi người dùng đã ở trang toàn màn hình /regulations-chat
  if (pathname === '/regulations-chat') {
    return null
  }

  return (
    <div className="chat-widget-root">
      {open && (
        <div className="chat-widget-popover" role="dialog" aria-label="Trợ lý AI Nội quy">
          <div className="chat-widget-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BotIcon size={18} />
              <strong>Hỏi nhanh nội quy AI</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Link
                to="/regulations-chat"
                className="widget-expand-link"
                onClick={() => setOpen(false)}
              >
                Mở rộng
              </Link>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ color: '#fff', padding: '2px 6px' }}
                onClick={() => setOpen(false)}
                aria-label="Thu gọn trợ lý AI"
              >
                ✕
              </button>
            </div>
          </div>
          <RegulationsChatPanel compact onNavigateAway={() => setOpen(false)} />
        </div>
      )}

      <button
        type="button"
        className="chat-fab"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Mở trợ lý AI nội quy"
        title="Hỏi đáp nội quy AI"
      >
        <BotIcon size={22} />
        <span>Hỏi AI</span>
      </button>
    </div>
  )
}
