import { useCallback, useEffect, useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

import { fetchRawRegulationArrayBufferApi } from '../api/ai'
import { computePdfPageHighlights } from '../utils/docHighlight'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

function PdfPageView({
  pdfDoc,
  pageNumber,
  scale,
  isTargetPage,
  isPrimaryTarget,
  highlightLines,
  clauseContent,
  clauseCode,
  onFirstHighlightReady,
  onHighlightsCounted,
}) {
  const wrapperRef = useRef(null)
  const canvasRef = useRef(null)
  const firstRectRef = useRef(null)
  const [inView, setInView] = useState(isTargetPage || pageNumber <= 2)
  const [renderedSize, setRenderedSize] = useState(null)
  const [rects, setRects] = useState([])

  // Lazy-load các trang xa để PDF 19+ trang mở tức thì
  useEffect(() => {
    if (inView) return
    const el = wrapperRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true)
          observer.disconnect()
        }
      },
      { rootMargin: '700px 0px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [inView])

  useEffect(() => {
    if (!inView || !pdfDoc) return
    let cancelled = false
    let renderTask = null

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber)
        if (cancelled) return

        const viewport = page.getViewport({ scale })
        setRenderedSize({ width: viewport.width, height: viewport.height })

        const canvas = canvasRef.current
        if (canvas) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2)
          canvas.width = Math.floor(viewport.width * dpr)
          canvas.height = Math.floor(viewport.height * dpr)
          canvas.style.width = `${viewport.width}px`
          canvas.style.height = `${viewport.height}px`

          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            renderTask = page.render({ canvasContext: ctx, viewport })
            await renderTask.promise
          }
        }
        if (cancelled) return

        if (isTargetPage) {
          const textContent = await page.getTextContent()
          if (cancelled) return
          const computed = computePdfPageHighlights(
            textContent,
            viewport,
            pdfjsLib.Util,
            highlightLines,
            clauseContent
          )
          setRects(computed)
          onHighlightsCounted?.(pageNumber, computed.length)
        } else {
          setRects([])
        }
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException' && !cancelled) {
          // Bỏ qua lỗi hủy render khi zoom/đổi trang nhanh
        }
      }
    }

    renderPage()
    return () => {
      cancelled = true
      if (renderTask) {
        try {
          renderTask.cancel()
        } catch {
          // ignore
        }
      }
    }
  }, [inView, pdfDoc, pageNumber, scale, isTargetPage, highlightLines, clauseContent, onHighlightsCounted])

  useEffect(() => {
    if (isPrimaryTarget && rects.length > 0 && firstRectRef.current) {
      onFirstHighlightReady?.(firstRectRef.current)
    } else if (isPrimaryTarget && renderedSize && rects.length === 0 && wrapperRef.current) {
      onFirstHighlightReady?.(wrapperRef.current)
    }
  }, [isPrimaryTarget, rects, renderedSize, onFirstHighlightReady])

  return (
    <div
      ref={wrapperRef}
      className={`pdf-page-card ${isTargetPage ? 'pdf-page-target' : ''}`}
      style={{
        width: renderedSize ? `${renderedSize.width}px` : `${Math.round(595 * scale)}px`,
        minHeight: renderedSize ? `${renderedSize.height}px` : `${Math.round(842 * scale)}px`,
      }}
    >
      <div className="pdf-page-badge">
        Trang {pageNumber}
        {isTargetPage && rects.length > 0 && (
          <span className="pdf-page-hit-pill">· {rects.length} dòng khớp [{clauseCode}]</span>
        )}
      </div>

      <div
        className="pdf-page-canvas-wrap"
        style={{
          width: renderedSize ? `${renderedSize.width}px` : '100%',
          height: renderedSize ? `${renderedSize.height}px` : `${Math.round(842 * scale)}px`,
        }}
      >
        <canvas ref={canvasRef} className="pdf-page-canvas" />

        {rects.length > 0 && (
          <div className="pdf-highlight-layer" aria-label={`Đoạn trích dẫn [${clauseCode}]`}>
            {rects.map((r, idx) => (
              <div
                key={idx}
                ref={idx === 0 ? firstRectRef : null}
                className={`pdf-highlight-rect ${idx === 0 ? 'pdf-highlight-rect-first' : ''}`}
                style={{
                  left: `${r.leftPct}%`,
                  top: `${r.topPct}%`,
                  width: `${r.widthPct}%`,
                  height: `${r.heightPct}%`,
                }}
              />
            ))}
            <span
              className="pdf-highlight-tag"
              style={{
                left: `${Math.min(rects[0].leftPct, 75)}%`,
                top:
                  rects[0].topPct < 4
                    ? `calc(${rects[0].topPct + rects[0].heightPct}% + 4px)`
                    : `calc(${rects[0].topPct}% - 22px)`,
              }}
            >
              Trích dẫn [{clauseCode}]
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

export default function PdfHighlightViewer({
  filename,
  targetPages = [],
  highlightLines,
  clauseContent,
  clauseCode,
  zoom = 1,
  scrollTrigger = 0,
  onReady,
}) {
  const [pdfDoc, setPdfDoc] = useState(null)
  const [numPages, setNumPages] = useState(0)
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [errorMsg, setErrorMsg] = useState('')
  const firstHighlightElRef = useRef(null)
  const scrolledOnceRef = useRef(false)
  const countsMapRef = useRef(new Map())

  const baseScale = 1.25 * zoom
  const effectiveTargetPages =
    targetPages && targetPages.length > 0
      ? targetPages
      : numPages > 0
        ? Array.from({ length: numPages }, (_, i) => i + 1)
        : [1]
  const primaryPage = effectiveTargetPages[0] || 1

  useEffect(() => {
    let cancelled = false
    let loadedDoc = null
    if (!filename) return

    const loadPdf = async () => {
      setStatus('loading')
      setErrorMsg('')
      setPdfDoc(null)
      setNumPages(0)
      firstHighlightElRef.current = null
      scrolledOnceRef.current = false
      countsMapRef.current = new Map()

      try {
        const buffer = await fetchRawRegulationArrayBufferApi(filename)
        if (cancelled) return
        const task = pdfjsLib.getDocument({ data: new Uint8Array(buffer) })
        loadedDoc = await task.promise
        if (cancelled) {
          loadedDoc.destroy()
          return
        }
        setPdfDoc(loadedDoc)
        setNumPages(loadedDoc.numPages)
        setStatus('ready')
        onReady?.({
          matchCount: null,
          totalPages: loadedDoc.numPages,
          targetPages: targetPages?.length ? targetPages : [1],
        })
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Không thể hiển thị tệp PDF gốc.')
          setStatus('error')
        }
      }
    }

    loadPdf()
    return () => {
      cancelled = true
      if (loadedDoc) {
        loadedDoc.destroy()
      }
    }
  }, [filename, clauseCode, onReady, targetPages])

  const handleFirstHighlightReady = useCallback((el) => {
    firstHighlightElRef.current = el
    if (!scrolledOnceRef.current && el) {
      scrolledOnceRef.current = true
      setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 100)
    }
  }, [])

  const handleHighlightsCounted = useCallback(
    (pg, count) => {
      countsMapRef.current.set(pg, count)
      let total = 0
      for (const v of countsMapRef.current.values()) total += v
      onReady?.({
        matchCount: total,
        totalPages: numPages || undefined,
        targetPages: targetPages?.length ? targetPages : [1],
      })
    },
    [onReady, numPages, targetPages]
  )

  useEffect(() => {
    if (scrollTrigger > 0 && firstHighlightElRef.current) {
      firstHighlightElRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [scrollTrigger])

  return (
    <div className="native-doc-stage pdf-stage">
      {status === 'loading' && (
        <div className="native-doc-loading">Đang dựng trang tài liệu PDF gốc...</div>
      )}
      {status === 'error' && <div className="alert-box alert-error">{errorMsg}</div>}
      {pdfDoc &&
        Array.from({ length: numPages }, (_, i) => {
          const pg = i + 1
          return (
            <PdfPageView
              key={pg}
              pdfDoc={pdfDoc}
              pageNumber={pg}
              scale={baseScale}
              isTargetPage={effectiveTargetPages.includes(pg)}
              isPrimaryTarget={pg === primaryPage}
              highlightLines={highlightLines}
              clauseContent={clauseContent}
              clauseCode={clauseCode}
              onFirstHighlightReady={handleFirstHighlightReady}
              onHighlightsCounted={handleHighlightsCounted}
            />
          )
        })}
    </div>
  )
}
