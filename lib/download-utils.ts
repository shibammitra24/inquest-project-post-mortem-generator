import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx'
import { marked } from 'marked'
import { jsPDF } from 'jspdf'
import html2canvas from 'html2canvas'

export async function downloadAsMd(content: string, filename: string) {
  try {
    const blob = new Blob([content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${filename}.md`
    a.click()
    URL.revokeObjectURL(url)
  } catch (error) {
    console.error('Error downloading MD:', error)
  }
}

export async function downloadAsDocx(content: string, filename: string) {
  try {
    const tokens = marked.lexer(content)
    const children: any[] = []

    children.push(
      new Paragraph({
        text: 'Post-Mortem Report',
        heading: HeadingLevel.TITLE,
        spacing: { after: 400 },
      })
    )

    tokens.forEach((token) => {
      if (token.type === 'heading') {
        let level = HeadingLevel.HEADING_1 as any
        if (token.depth === 2) level = HeadingLevel.HEADING_2
        if (token.depth === 3) level = HeadingLevel.HEADING_3

        children.push(
          new Paragraph({
            text: token.text,
            heading: level,
            spacing: { before: 240, after: 120 },
          })
        )
      } else if (token.type === 'paragraph') {
        children.push(
          new Paragraph({
            children: [new TextRun(token.text)],
            spacing: { after: 120 },
          })
        )
      } else if (token.type === 'list') {
        token.items.forEach((item: any) => {
          children.push(
            new Paragraph({
              text: item.text,
              bullet: { level: 0 },
              spacing: { after: 60 },
            })
          )
        })
      }
    })

    const doc = new Document({
      sections: [{ properties: {}, children }],
    })

    const blob = await Packer.toBlob(doc)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${filename}.docx`
    a.click()
    URL.revokeObjectURL(url)
  } catch (error) {
    console.error('Error downloading DOCX:', error)
  }
}

export async function downloadAsPdf(elementId: string, filename: string) {
  let iframe: HTMLIFrameElement | null = null

  try {
    const element = document.getElementById(elementId)
    if (!element) return

    const BRAND_RED  = '#ef4444'
    const BRAND_GREEN = '#10b981'
    const TEXT_MAIN  = '#1a1a1a'
    const TEXT_MUTED = '#666666'
    const BORDER     = '#e5e5e5'
    const BG_LIGHT   = '#f9fafb'

    // ── Step 1: Build a fully isolated iframe "Clean Room" ────────────────────
    // html2canvas reads computed styles from the document the target element
    // lives in. By placing content inside a bare iframe with ONLY our HEX-only
    // stylesheet, it never encounters Tailwind's lab()/oklch() colors → no crash.
    iframe = document.createElement('iframe')
    Object.assign(iframe.style, {
      position:   'fixed',
      top:        '0',
      left:       '-9999px',
      width:      '860px',
      height:     '10px',   // expands later once content is mounted
      border:     'none',
      visibility: 'hidden',
    })
    document.body.appendChild(iframe)

    const iframeDoc = iframe.contentDocument!
    iframeDoc.open()
    iframeDoc.write(`<!DOCTYPE html><html><head><style>
      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
      body { background: #fff; font-family: Arial, Helvetica, sans-serif;
             line-height: 1.6; color: ${TEXT_MAIN}; width: 860px; }
      #root { padding: 60px; }
      .hdr  { border-bottom: 4px solid ${TEXT_MAIN}; padding-bottom: 18px; margin-bottom: 36px;
              display: flex; justify-content: space-between; align-items: flex-end; }
      .meta { background: ${BG_LIGHT}; border: 1px solid ${BORDER}; padding: 18px;
              margin-bottom: 36px; display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
      .ftr  { margin-top: 48px; padding-top: 8px; border-top: 1px solid ${BORDER};
              display: flex; justify-content: space-between;
              font-size: 9px; font-weight: 700; color: ${TEXT_MUTED}; text-transform: uppercase; }
    </style></head><body>
      <div id="root">
        <div class="hdr">
          <div>
            <h1 style="font-size:30px;font-weight:900;text-transform:uppercase;letter-spacing:-1px">
              IN<span style="color:${BRAND_RED}">QUEST</span></h1>
            <p style="font-size:9px;font-weight:700;letter-spacing:.18em;color:${TEXT_MUTED};text-transform:uppercase;margin-top:4px">
              Forensic Analysis Report</p>
          </div>
          <div style="text-align:right;font-size:9px;font-weight:700;color:${TEXT_MUTED}">
            <p>CASE_ID: ${Math.random().toString(36).substring(2, 10).toUpperCase()}</p>
            <p style="margin-top:2px">DATE: ${new Date().toLocaleDateString()}</p>
          </div>
        </div>
        <div class="meta">
          <div>
            <span style="display:block;font-size:8px;font-weight:900;color:${BRAND_RED};text-transform:uppercase;margin-bottom:3px">Project</span>
            <span style="font-size:13px;font-weight:700">${filename.replace(/^inquest-/, '').replace(/-/g, ' ')}</span>
          </div>
          <div>
            <span style="display:block;font-size:8px;font-weight:900;color:${BRAND_RED};text-transform:uppercase;margin-bottom:3px">Analyst</span>
            <span style="font-size:13px;font-weight:700">INQUEST_v1.0</span>
          </div>
        </div>
        <div id="mount"></div>
        <div class="ftr">
          <span>Confidential Forensic Data</span>
          <span>Property of Inquest Agent System</span>
        </div>
      </div>
    </body></html>`)
    iframeDoc.close()

    // ── Step 2: Clone & sanitize — strip ALL Tailwind classes & inline styles ─
    const mount = iframeDoc.getElementById('mount')!
    const clone = element.cloneNode(true) as HTMLElement

    const sanitize = (el: HTMLElement) => {
      const tag      = el.tagName
      const wasGreen = el.classList?.contains('border-green-500') ||
                       el.classList?.contains('border-l-green-500')
      el.removeAttribute('class')
      el.removeAttribute('style')

      if      (tag === 'H2') el.style.cssText = `font-size:20px;font-weight:800;margin:28px 0 12px;border-bottom:2px solid ${TEXT_MAIN};padding-bottom:4px;text-transform:uppercase;`
      else if (tag === 'H3') el.style.cssText = `font-size:15px;font-weight:700;margin:18px 0 8px;`
      else if (tag === 'P')  el.style.cssText = `font-size:12px;margin-bottom:10px;text-align:justify;`
      else if (tag === 'BLOCKQUOTE') el.style.cssText = `border-left:5px solid ${BRAND_RED};padding:12px 24px;margin:20px 0;background:${BG_LIGHT};font-style:italic;`
      else if (tag === 'UL' || tag === 'OL') el.style.cssText = `padding-left:22px;margin-bottom:10px;`
      else if (tag === 'LI')     el.style.cssText = `font-size:12px;margin-bottom:5px;`
      else if (tag === 'CODE')   el.style.cssText = `background:${BG_LIGHT};border:1px solid ${BORDER};padding:1px 4px;font-family:monospace;font-size:10px;color:${BRAND_RED};`
      else if (tag === 'STRONG') el.style.fontWeight = '700'
      else if (tag === 'EM')     el.style.fontStyle  = 'italic'

      if (wasGreen) el.style.cssText =
        `border-left:5px solid ${BRAND_GREEN};background:#f0fdf4;padding:16px 20px;margin:16px 0;border:1px solid #dcfce7;border-left-width:5px;`

      Array.from(el.children).forEach(c => sanitize(c as HTMLElement))
    }
    sanitize(clone)
    mount.appendChild(clone)

    // ── Step 3: Wait for iframe layout, expand to full height, then capture ───
    await new Promise(r => setTimeout(r, 150))
    const root = iframeDoc.getElementById('root')!
    iframe.style.height = root.scrollHeight + 'px'
    await new Promise(r => setTimeout(r, 50))

    // html2canvas runs against the IFRAME's document → zero Tailwind exposure
    const canvas = await html2canvas(root, {
      scale:           1.8,    // sharp but not massive
      useCORS:         true,
      logging:         false,
      backgroundColor: '#ffffff',
      windowWidth:     860,
    })

    // ── Step 4: JPEG compression — ~90% smaller than PNG ─────────────────────
    const imgData = canvas.toDataURL('image/jpeg', 0.85)

    // ── Step 5: Paginate into A4 with proper margins & white-mask borders ─────
    const MARGIN = 14   // mm
    const pdf    = new jsPDF('p', 'mm', 'a4')
    const pageW  = pdf.internal.pageSize.getWidth()
    const pageH  = pdf.internal.pageSize.getHeight()
    const printW = pageW  - MARGIN * 2
    const printH = pageH  - MARGIN * 2

    const imgProps  = pdf.getImageProperties(imgData)
    const totalH    = (imgProps.height * printW) / imgProps.width  // mm

    let remaining = totalH
    let offset    = 0   // how far (mm) down the image we've already printed

    while (remaining > 0) {
      // White page background
      pdf.setFillColor(255, 255, 255)
      pdf.rect(0, 0, pageW, pageH, 'F')

      // Stamp the full image shifted up by `offset`
      pdf.addImage(imgData, 'JPEG', MARGIN, MARGIN - offset, printW, totalH, '', 'FAST')

      // Four white masks to cover anything outside the margin box
      pdf.setFillColor(255, 255, 255)
      pdf.rect(0,              0,              pageW,  MARGIN, 'F')  // top
      pdf.rect(0,              pageH - MARGIN, pageW,  MARGIN, 'F')  // bottom
      pdf.rect(0,              0,              MARGIN, pageH,  'F')  // left
      pdf.rect(pageW - MARGIN, 0,              MARGIN, pageH,  'F')  // right

      offset    += printH
      remaining -= printH
      if (remaining > 0) pdf.addPage()
    }

    pdf.save(`${filename}_report.pdf`)

  } catch (err) {
    console.error('PDF error:', err)
    throw err  // re-throw so page.tsx can show its own error UI
  } finally {
    if (iframe?.parentNode) iframe.parentNode.removeChild(iframe)
  }
}
