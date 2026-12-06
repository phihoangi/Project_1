/**
 * Thuật toán đối chiếu & tô sáng trực tiếp đoạn trích dẫn trên tài liệu gốc (DOCX DOM & PDF Canvas).
 */

export function normalizeDocText(str) {
  if (!str) return ''
  return str
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

function getNgramOverlapRatio(candidateNorm, targetNorm, n = 3) {
  const words = candidateNorm.split(' ').filter(Boolean)
  if (words.length < n) {
    return targetNorm.includes(candidateNorm) ? 1 : 0
  }
  const total = words.length - n + 1
  let hits = 0
  for (let i = 0; i < total; i++) {
    const gram = words.slice(i, i + n).join(' ')
    if (targetNorm.includes(gram)) hits += 1
  }
  return hits / total
}

function buildClauseMatcher(highlightLines = [], clauseContent = '') {
  const normLines = (highlightLines || []).map(normalizeDocText).filter((s) => s.length >= 3)
  const fullClauseNorm = normalizeDocText(
    [...(highlightLines || []), clauseContent || ''].join(' ')
  )
  const normLineSet = new Set(normLines)

  const isStrongMatch = (candNorm) => {
    if (!candNorm || candNorm.length < 12) return false
    if (fullClauseNorm.includes(candNorm)) return true
    for (const ln of normLines) {
      if (ln.length >= 14 && (candNorm.includes(ln) || ln.includes(candNorm))) {
        return true
      }
    }
    const words = candNorm.split(' ').filter(Boolean)
    if (words.length >= 5) {
      return getNgramOverlapRatio(candNorm, fullClauseNorm, 3) >= 0.7
    }
    if (words.length >= 3) {
      return getNgramOverlapRatio(candNorm, fullClauseNorm, 2) >= 0.78
    }
    return false
  }

  const isWeakBridgeMatch = (candNorm) => {
    if (!candNorm || candNorm.length < 3) return false
    if (normLineSet.has(candNorm)) return true
    if (candNorm.length >= 5 && fullClauseNorm.includes(candNorm)) return true
    return false
  }

  return { fullClauseNorm, normLines, isStrongMatch, isWeakBridgeMatch }
}

function pickDominantCluster(entries, maxGap = 3) {
  // entries: [{ idx, weight }] sorted by idx
  if (entries.length === 0) return new Set()
  const clusters = []
  let current = [entries[0]]

  for (let i = 1; i < entries.length; i++) {
    if (entries[i].idx - current[current.length - 1].idx <= maxGap) {
      current.push(entries[i])
    } else {
      clusters.push(current)
      current = [entries[i]]
    }
  }
  clusters.push(current)

  let bestWeight = 0
  for (const cl of clusters) {
    const w = cl.reduce((acc, item) => acc + item.weight, 0)
    cl.totalWeight = w
    if (w > bestWeight) bestWeight = w
  }

  const kept = new Set()
  for (const cl of clusters) {
    if (cl.totalWeight >= bestWeight * 0.45) {
      for (const item of cl) kept.add(item.idx)
    }
  }
  return kept
}

/**
 * Tô sáng trực tiếp các đoạn văn bản / ô bảng tương ứng trong DOM đã render bởi `docx-preview`.
 */
export function highlightDocxContainer(container, highlightLines = [], clauseContent = '', clauseCode = '') {
  if (!container) return { matchCount: 0, firstElement: null }

  // Xóa highlight cũ nếu có
  container.querySelectorAll('.docx-native-highlight, .docx-native-highlight-first').forEach((el) => {
    el.classList.remove('docx-native-highlight', 'docx-native-highlight-first')
    el.removeAttribute('data-cite-label')
  })

  const matcher = buildClauseMatcher(highlightLines, clauseContent)
  if (!matcher.fullClauseNorm) return { matchCount: 0, firstElement: null }

  // Lấy các phần tử lá chứa văn bản trong tài liệu Word (p, li, td, th)
  const rawNodes = Array.from(container.querySelectorAll('p, li, td, th'))
  const blocks = rawNodes.filter((el) => {
    // Bỏ qua phần tử cha nếu bên trong đã có <p> hoặc <li> con để tránh tô chồng
    if ((el.tagName === 'TD' || el.tagName === 'TH' || el.tagName === 'LI') && el.querySelector('p')) {
      return false
    }
    const text = normalizeDocText(el.textContent || '')
    return text.length >= 2
  })

  const blockNorms = blocks.map((el) => normalizeDocText(el.textContent || ''))
  const strongEntries = []

  blockNorms.forEach((norm, idx) => {
    if (matcher.isStrongMatch(norm)) {
      strongEntries.push({ idx, weight: norm.length })
    }
  })

  // Nếu tiêu đề/đoạn quá ngắn chưa khớp mạnh, nới lỏng khớp theo dòng
  if (strongEntries.length === 0) {
    blockNorms.forEach((norm, idx) => {
      if (matcher.isWeakBridgeMatch(norm)) {
        strongEntries.push({ idx, weight: norm.length })
      }
    })
  }

  const keptStrong = pickDominantCluster(strongEntries, 2)
  if (keptStrong.size === 0) return { matchCount: 0, firstElement: null }

  // Mở rộng giữ các đoạn ngắn (tiêu đề nhỏ, gạch đầu dòng ngắn) nằm sát hoặc kẹp giữa cụm khớp mạnh
  const finalIndices = new Set(keptStrong)
  const sortedStrong = Array.from(keptStrong).sort((a, b) => a - b)
  const minIdx = Math.max(0, sortedStrong[0] - 2)
  const maxIdx = Math.min(blocks.length - 1, sortedStrong[sortedStrong.length - 1] + 2)

  for (let i = minIdx; i <= maxIdx; i++) {
    if (finalIndices.has(i)) continue
    if (matcher.isWeakBridgeMatch(blockNorms[i])) {
      finalIndices.add(i)
    }
  }

  const orderedIndices = Array.from(finalIndices).sort((a, b) => a - b)
  let firstElement = null
  orderedIndices.forEach((idx, orderPos) => {
    const el = blocks[idx]
    el.classList.add('docx-native-highlight')
    if (orderPos === 0) {
      el.classList.add('docx-native-highlight-first')
      if (clauseCode) {
        el.setAttribute('data-cite-label', `Trích dẫn [${clauseCode}]`)
      }
      firstElement = el
    }
  })

  return { matchCount: orderedIndices.length, firstElement }
}

/**
 * Tính tọa độ phần trăm (leftPct, topPct, widthPct, heightPct) của các dòng văn bản khớp
 * trên 1 trang PDF để vẽ lớp highlight trực tiếp đè lên canvas trang PDF gốc.
 */
export function computePdfPageHighlights(textContent, viewport, pdfUtil, highlightLines = [], clauseContent = '') {
  if (!textContent?.items?.length || !viewport) return []

  const matcher = buildClauseMatcher(highlightLines, clauseContent)
  if (!matcher.fullClauseNorm) return []

  // Chuyển từng text item sang tọa độ viewport CSS pixel
  const mappedItems = []
  for (const item of textContent.items) {
    if (!item || typeof item.str !== 'string' || !item.str.trim()) continue
    const tx = pdfUtil.transform(viewport.transform, item.transform)
    const fontHeight = Math.hypot(tx[2], tx[3]) || Math.abs((item.height || 10) * viewport.scale) || 12
    const width = Math.max(Math.abs((item.width || 0) * viewport.scale), 4)
    const height = Math.max(fontHeight * 1.18, 10)
    const left = tx[4]
    const top = tx[5] - fontHeight * 0.88

    if (!Number.isFinite(left) || !Number.isFinite(top) || !Number.isFinite(width)) continue
    mappedItems.push({
      str: item.str,
      left,
      top,
      right: left + width,
      bottom: top + height,
      height,
      centerY: top + height / 2,
    })
  }

  if (mappedItems.length === 0) return []

  // Gom nhóm text items thành các dòng trực quan theo tọa độ Y
  const sorted = [...mappedItems].sort((a, b) => a.centerY - b.centerY || a.left - b.left)
  const visualLines = []

  for (const it of sorted) {
    let placed = false
    for (let i = visualLines.length - 1; i >= Math.max(0, visualLines.length - 4); i--) {
      const line = visualLines[i]
      const tol = Math.max(4, Math.min(line.avgHeight, it.height) * 0.55)
      if (Math.abs(line.centerY - it.centerY) <= tol) {
        line.items.push(it)
        line.centerY = (line.centerY * (line.items.length - 1) + it.centerY) / line.items.length
        line.avgHeight = (line.avgHeight * (line.items.length - 1) + it.height) / line.items.length
        placed = true
        break
      }
    }
    if (!placed) {
      visualLines.push({
        items: [it],
        centerY: it.centerY,
        avgHeight: it.height,
      })
    }
  }

  visualLines.sort((a, b) => a.centerY - b.centerY)

  const lineNorms = visualLines.map((line) => {
    line.items.sort((a, b) => a.left - b.left)
    let raw = ''
    for (let i = 0; i < line.items.length; i++) {
      const cur = line.items[i]
      if (i > 0) {
        const prev = line.items[i - 1]
        const gap = cur.left - prev.right
        if (gap > Math.max(1.5, cur.height * 0.14)) {
          raw += ' '
        }
      }
      raw += cur.str
    }
    return normalizeDocText(raw)
  })

  const strongEntries = []
  lineNorms.forEach((norm, idx) => {
    if (matcher.isStrongMatch(norm)) {
      strongEntries.push({ idx, weight: norm.length })
    }
  })

  if (strongEntries.length === 0) {
    // Dự phòng: kiểm tra cặp 2 dòng liền kề bị ngắt giữa câu
    for (let i = 0; i < lineNorms.length - 1; i++) {
      const pairNorm = `${lineNorms[i]} ${lineNorms[i + 1]}`.trim()
      if (matcher.isStrongMatch(pairNorm)) {
        strongEntries.push({ idx: i, weight: lineNorms[i].length })
        strongEntries.push({ idx: i + 1, weight: lineNorms[i + 1].length })
      }
    }
  }

  const keptStrong = pickDominantCluster(strongEntries, 2)
  if (keptStrong.size === 0) return []

  const finalIndices = new Set(keptStrong)
  const sortedStrong = Array.from(keptStrong).sort((a, b) => a - b)
  const minIdx = Math.max(0, sortedStrong[0] - 2)
  const maxIdx = Math.min(visualLines.length - 1, sortedStrong[sortedStrong.length - 1] + 2)

  for (let i = minIdx; i <= maxIdx; i++) {
    if (finalIndices.has(i)) continue
    if (matcher.isWeakBridgeMatch(lineNorms[i])) {
      finalIndices.add(i)
    }
  }

  const rects = []
  const ordered = Array.from(finalIndices).sort((a, b) => a - b)
  for (const idx of ordered) {
    const items = visualLines[idx].items
    let minL = Infinity
    let minT = Infinity
    let maxR = -Infinity
    let maxB = -Infinity
    for (const it of items) {
      if (it.left < minL) minL = it.left
      if (it.top < minT) minT = it.top
      if (it.right > maxR) maxR = it.right
      if (it.bottom > maxB) maxB = it.bottom
    }
    const padX = 3
    const padY = 1.5
    const left = Math.max(0, minL - padX)
    const top = Math.max(0, minT - padY)
    const right = Math.min(viewport.width, maxR + padX)
    const bottom = Math.min(viewport.height, maxB + padY)
    if (right <= left || bottom <= top) continue

    rects.push({
      leftPct: (left / viewport.width) * 100,
      topPct: (top / viewport.height) * 100,
      widthPct: ((right - left) / viewport.width) * 100,
      heightPct: ((bottom - top) / viewport.height) * 100,
    })
  }

  return rects
}
