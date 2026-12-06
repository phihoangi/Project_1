import { useEffect, useRef, useState } from 'react'
import { renderAsync } from 'docx-preview'

import { fetchRawRegulationArrayBufferApi } from '../api/ai'
import { highlightDocxContainer } from '../utils/docHighlight'

export default function DocxHighlightViewer({
  filename,
  highlightLines,
  clauseContent,
  clauseCode,
  zoom = 1,
  scrollTrigger = 0,
  onReady,
}) {
  const hostRef = useRef(null)
  const firstMatchRef = useRef(null)
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    let cancelled = false
    const host = hostRef.current
    if (!filename || !host) return

    const loadAndRender = async () => {
      setStatus('loading')
      setErrorMsg('')
      firstMatchRef.current = null
      host.innerHTML = ''

      try {
        const buffer = await fetchRawRegulationArrayBufferApi(filename)
        if (cancelled) return

        const styleContainer = document.createElement('div')
        const bodyContainer = document.createElement('div')
        host.appendChild(styleContainer)
        host.appendChild(bodyContainer)

        await renderAsync(buffer, bodyContainer, styleContainer, {
          className: 'op-docx',
          inWrapper: true,
          ignoreWidth: false,
          ignoreHeight: true,
          ignoreFonts: false,
          breakPages: true,
          renderHeaders: true,
          renderFooters: true,
          useBase64URL: true,
        })
        if (cancelled) return

        const { matchCount, firstElement } = highlightDocxContainer(
          bodyContainer,
          highlightLines,
          clauseContent,
          clauseCode
        )
        firstMatchRef.current = firstElement
        setStatus('ready')
        onReady?.({ matchCount, totalPages: null, targetPages: [] })

        if (firstElement) {
          setTimeout(() => {
            if (!cancelled) {
              firstElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
          }, 120)
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Không thể hiển thị tệp DOCX gốc.')
          setStatus('error')
        }
      }
    }

    loadAndRender()
    return () => {
      cancelled = true
    }
  }, [filename, highlightLines, clauseContent, clauseCode, onReady])

  useEffect(() => {
    if (scrollTrigger > 0 && firstMatchRef.current) {
      firstMatchRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [scrollTrigger])

  return (
    <div className="native-doc-stage">
      {status === 'loading' && (
        <div className="native-doc-loading">Đang dựng trang văn bản Word (.docx) gốc...</div>
      )}
      {status === 'error' && <div className="alert-box alert-error">{errorMsg}</div>}
      <div
        className="docx-zoom-shell"
        style={{
          zoom: zoom,
          display: status === 'error' ? 'none' : 'block',
        }}
      >
        <div ref={hostRef} className="docx-render-host" />
      </div>
    </div>
  )
}
