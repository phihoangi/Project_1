import { useCallback, useEffect, useState } from 'react'

import { getRegulationClauseApi } from '../api/ai'
import DocxHighlightViewer from './DocxHighlightViewer'
import PdfHighlightViewer from './PdfHighlightViewer'

function getFileBadge(fileType, filename) {
  const lower = (filename || '').toLowerCase()
  if (fileType === 'pdf' || lower.endsWith('.pdf')) return { ext: 'PDF', cls: 'doc-badge-pdf' }
  if (fileType === 'docx' || lower.endsWith('.docx') || lower.endsWith('.doc')) {
    return { ext: 'DOCX', cls: 'doc-badge-docx' }
  }
  return { ext: 'DOC', cls: 'doc-badge-doc' }
}

function cleanDocDisplayName(filename) {
  if (!filename) return 'Sổ tay nội quy khu đô thị Vinhomes Ocean Park 1'
  return filename.replace(/^_+/, '').replace(/\.(pdf|docx|doc|md)$/i, '')
}

export default function CitationModal({ clauseCode, onClose }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [zoom, setZoom] = useState(1)
  const [renderMeta, setRenderMeta] = useState({ totalPages: null, targetPages: [] })

  useEffect(() => {
    if (!clauseCode) return
    let cancelled = false

    const fetchDetail = async () => {
      setLoading(true)
      setError('')
      setZoom(1)
      setRenderMeta({ totalPages: null, targetPages: [] })
      try {
        const res = await getRegulationClauseApi(clauseCode)
        if (!cancelled) {
          setData(res)
          setRenderMeta({
            totalPages: null,
            targetPages: res.target_pages || [],
          })
        }
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Không thể tải thông tin tài liệu gốc.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchDetail()
    return () => {
      cancelled = true
    }
  }, [clauseCode])

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', handleEsc)
    return () => document.removeEventListener('keydown', handleEsc)
  }, [onClose])

  const handleViewerReady = useCallback((info) => {
    setRenderMeta((prev) => ({
      totalPages: info.totalPages !== undefined && info.totalPages !== null ? info.totalPages : prev.totalPages,
      targetPages: info.targetPages?.length ? info.targetPages : prev.targetPages,
    }))
  }, [])

  if (!clauseCode) return null

  const badge = getFileBadge(data?.file_type, data?.source_file)
  const isPdf = data?.file_type === 'pdf'
  const isDocx = data?.file_type === 'docx'

  const pageHint =
    isPdf && renderMeta.targetPages?.length
      ? `Trang ${renderMeta.targetPages.join(', ')}${renderMeta.totalPages ? ` / ${renderMeta.totalPages}` : ''}`
      : null

  return (
    <div
      className="modal-backdrop doc-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-viewer-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className="modal-card doc-viewer-modal doc-viewer-modal-wide">
        <div className="doc-viewer-header">
          <div className="doc-viewer-title-wrap">
            <div className="doc-viewer-meta-row">
              <span className={`doc-type-badge ${badge.cls}`}>{badge.ext}</span>
              <span className="doc-verified-pill">✓ Tài liệu gốc</span>
              {pageHint && <span className="doc-page-pill">{pageHint}</span>}
            </div>
            <h3 id="doc-viewer-title" className="doc-viewer-title">
              {cleanDocDisplayName(data?.source_file)}
            </h3>
          </div>

          <div className="doc-viewer-actions">
            {data?.has_raw_file && (isPdf || isDocx) && (
              <div className="doc-zoom-group" aria-label="Thu phóng tài liệu">
                <button
                  type="button"
                  className="doc-zoom-btn"
                  onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
                  title="Thu nhỏ"
                >
                  −
                </button>
                <span className="doc-zoom-val tabular-nums">{Math.round(zoom * 100)}%</span>
                <button
                  type="button"
                  className="doc-zoom-btn"
                  onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
                  title="Phóng to"
                >
                  +
                </button>
              </div>
            )}

            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              aria-label="Đóng cửa sổ tài liệu"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="doc-viewer-body doc-viewer-body-native">
          {loading ? (
            <div className="native-doc-loading">Đang tải tài liệu gốc...</div>
          ) : error ? (
            <div className="alert-box alert-error">{error}</div>
          ) : data?.has_raw_file && isPdf ? (
            <PdfHighlightViewer
              filename={data.source_file}
              targetPages={data.target_pages}
              highlightLines={data.highlight_lines}
              clauseContent={data.clause_content}
              clauseCode={clauseCode}
              zoom={zoom}
              onReady={handleViewerReady}
            />
          ) : data?.has_raw_file && isDocx ? (
            <DocxHighlightViewer
              filename={data.source_file}
              highlightLines={data.highlight_lines}
              clauseContent={data.clause_content}
              clauseCode={clauseCode}
              zoom={zoom}
              onReady={handleViewerReady}
            />
          ) : (
            <div className="doc-paper">
              {(data?.document_clauses || []).map((sec) => (
                <article
                  key={sec.code}
                  className={`doc-section ${sec.is_target ? 'doc-section-highlighted' : 'doc-section-context'}`}
                >
                  <h4 className="doc-section-heading">
                    <span className="doc-section-code">[{sec.code}]</span> {sec.title}
                  </h4>
                  <div className="doc-section-content">
                    {sec.content.split('\n').map((line, idx) =>
                      line.trim() ? <p key={idx}>{line}</p> : null
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
