import { useEffect, useRef, useState } from 'react'

import { askRegulationsApi } from '../api/ai'
import { useAuth } from '../context/AuthContext'
import { useRouter } from '../context/RouterContext'
import CitationModal from './CitationModal'

const SUGGESTED_QUESTIONS = [
  'Giờ thi công sửa chữa căn hộ từ thứ Hai đến thứ Sáu quy định thế nào?',
  'Chủ nhật tôi khoan tường lắp kệ trong căn hộ có được không?',
  'Tôi có được mang chó mèo vào khu vườn nướng BBQ hoặc bể bơi không?',
  'Tốc độ tối đa trong hầm gửi xe là bao nhiêu và mất thẻ cư dân thì làm gì?',
  'Cư dân tòa Sapphire 2 có được sử dụng bể bơi nội khu Ngọc Trai không?',
]

const INLINE_CITE_RE = /(\[Đ\.\d+\])/g

function formatSourceShortName(filename) {
  if (!filename) return 'Sổ tay nội quy khu đô thị'
  return filename.replace(/^_+/, '')
}

function renderAnswerWithCitations(answerText, citations, onOpenCitation) {
  if (!answerText) return null
  const validCodes = new Set((citations || []).map((c) => c.code))
  if (validCodes.size === 0) return answerText

  const parts = answerText.split(INLINE_CITE_RE)
  return parts.map((part, idx) => {
    const match = part.match(/^\[(Đ\.\d+)\]$/)
    if (match && validCodes.has(match[1])) {
      const code = match[1]
      const citeObj = citations.find((c) => c.code === code)
      return (
        <button
          key={`${code}-${idx}`}
          type="button"
          className="inline-cite-ref"
          title={`Xem đối chiếu [${code}] ${citeObj?.title || ''} trong tài liệu gốc`}
          onClick={() => onOpenCitation(code)}
        >
          {code}
        </button>
      )
    }
    return <span key={idx}>{part}</span>
  })
}

let _msgSeq = 0

export default function RegulationsChatPanel({ compact = false, onNavigateAway }) {
  const { user } = useAuth()
  const { navigate } = useRouter()

  const [messages, setMessages] = useState([
    {
      id: ++_msgSeq,
      role: 'assistant',
      answer:
        'Xin chào! Tôi là Trợ lý giải đáp nội quy, biểu phí và thủ tục khu đô thị Vinhomes Ocean Park 1. Bạn hãy chọn câu hỏi gợi ý bên dưới hoặc nhập câu hỏi của mình.',
      citations: [],
      blocked: false,
      out_of_scope: false,
      fallback: false,
      model: null,
    },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [activeClauseCode, setActiveClauseCode] = useState(null)
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const trimmedLen = input.trim().length
  const isLengthInvalid = trimmedLen > 0 && (trimmedLen < 3 || trimmedLen > 500)
  const canSend = !sending && trimmedLen >= 3 && trimmedLen <= 500

  const sendQuestion = async (rawQuestion) => {
    const q = (rawQuestion ?? input).trim()
    if (sending || q.length < 3 || q.length > 500) return

    const userMsg = { id: ++_msgSeq, role: 'user', text: q }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setSending(true)

    try {
      const res = await askRegulationsApi(q)
      setMessages((prev) => [
        ...prev,
        {
          id: ++_msgSeq,
          role: 'assistant',
          questionAsked: q,
          answer: res.answer,
          citations: res.citations || [],
          blocked: Boolean(res.blocked),
          out_of_scope: Boolean(res.out_of_scope),
          fallback: Boolean(res.fallback),
          model: res.model || null,
        },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: ++_msgSeq,
          role: 'assistant',
          questionAsked: q,
          answer: err?.message || 'Không thể kết nối máy chủ trợ lý, vui lòng thử lại.',
          citations: [],
          blocked: true,
          out_of_scope: false,
          fallback: false,
          model: null,
        },
      ])
    } finally {
      setSending(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (canSend) sendQuestion()
    }
  }

  return (
    <div className={`chat-container ${compact ? 'chat-compact' : ''}`}>
      <div className="chat-messages">
        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div key={msg.id} className="chat-row chat-row-user">
                <div className="chat-bubble chat-bubble-user">{msg.text}</div>
              </div>
            )
          }

          const variantClass = msg.blocked
            ? 'chat-bubble-blocked'
            : msg.out_of_scope || msg.fallback
              ? 'chat-bubble-warn'
              : 'chat-bubble-ai'

          return (
            <div key={msg.id} className="chat-row chat-row-ai">
              <div className={`chat-bubble ${variantClass}`}>
                <div className="chat-answer-text">
                  {renderAnswerWithCitations(msg.answer, msg.citations, setActiveClauseCode)}
                </div>

                {msg.citations?.length > 0 && (
                  <div className="citation-section">
                    <div className="citation-header-label">
                      <span className="citation-shield-dot" aria-hidden="true">✓</span>
                      <span>Căn cứ tài liệu gốc ({msg.citations.length})</span>
                    </div>
                    <div className="citation-card-list">
                      {msg.citations.map((cite) => {
                        const key = `${msg.id}-${cite.code}`
                        const isPdf = (cite.source_file || '').toLowerCase().endsWith('.pdf')
                        return (
                          <button
                            key={key}
                            type="button"
                            className="citation-source-card"
                            onClick={() => setActiveClauseCode(cite.code)}
                            title="Bấm để mở và đối chiếu đoạn được trích dẫn trong tài liệu gốc"
                          >
                            <div className="citation-source-top">
                              <span className="citation-code-tag">{cite.code}</span>
                              <span className="citation-source-title">{cite.title}</span>
                              <span className="citation-open-cue">Đối chiếu ↗</span>
                            </div>
                            <p className="citation-source-excerpt">{cite.excerpt}</p>
                            <div className="citation-source-file">
                              <span className={`doc-mini-ext ${isPdf ? 'pdf' : 'docx'}`}>
                                {isPdf ? 'PDF' : 'DOCX'}
                              </span>
                              <span className="citation-source-filename">
                                {formatSourceShortName(cite.source_file)}
                              </span>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {msg.out_of_scope && user?.role === 'resident' && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ marginTop: '10px', padding: '6px 12px', fontSize: '12px' }}
                    onClick={() => {
                      if (onNavigateAway) onNavigateAway()
                      navigate('/my-tickets', {
                        state: { prefillQuestion: msg.questionAsked },
                      })
                    }}
                  >
                    Gửi câu hỏi / phản ánh cho BQL →
                  </button>
                )}
              </div>
            </div>
          )
        })}

        {sending && (
          <div className="chat-row chat-row-ai">
            <div className="chat-bubble chat-bubble-ai chat-typing">
              Đang đối chiếu Sổ tay nội quy...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {messages.length <= 2 && (
        <div className="chat-suggestions">
          {(compact ? SUGGESTED_QUESTIONS.slice(0, 3) : SUGGESTED_QUESTIONS).map((q) => (
            <button
              key={q}
              type="button"
              className="suggestion-chip"
              disabled={sending}
              onClick={() => sendQuestion(q)}
            >
              {q}
            </button>
          ))}
        </div>
      )}

      <form
        className="chat-input-bar"
        onSubmit={(e) => {
          e.preventDefault()
          sendQuestion()
        }}
      >
        <div className="chat-textarea-wrap">
          <textarea
            rows={2}
            className="form-input chat-textarea"
            placeholder="Nhập câu hỏi... (Enter để gửi)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={sending}
          />
          <div className={`char-counter tabular-nums ${isLengthInvalid ? 'invalid' : ''}`}>
            {trimmedLen}/500
          </div>
        </div>
        <button type="submit" className="btn btn-primary chat-send-btn" disabled={!canSend}>
          {sending ? 'Đang gửi...' : 'Gửi'}
        </button>
      </form>

      {activeClauseCode && (
        <CitationModal
          clauseCode={activeClauseCode}
          onClose={() => setActiveClauseCode(null)}
        />
      )}
    </div>
  )
}
