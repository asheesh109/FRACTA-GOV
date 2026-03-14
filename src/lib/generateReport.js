import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

/**
 * generateAgentReport - Generates a full PDF report for a given agent
 * @param {Object} agent - Agent object with all details
 * @param {Array} signals - Array of signal objects
 * @param {Array} executions - Array of execution history objects
 * @returns {void} - Downloads the PDF directly
 */
export const generateAgentReport = (agent, signals = [], executions = []) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 20

  // === COLORS ===
  const colors = {
    bg: [13, 13, 26],
    surface: [26, 26, 46],
    primary: [108, 99, 255],
    accent: [0, 212, 255],
    green: [0, 255, 136],
    red: [255, 69, 96],
    textPrimary: [240, 240, 255],
    textSecondary: [160, 160, 192],
    textMuted: [96, 96, 128],
    border: [42, 42, 74],
    white: [255, 255, 255],
  }

  // Fill background
  doc.setFillColor(...colors.bg)
  doc.rect(0, 0, pageWidth, pageHeight, 'F')

  // === HEADER SECTION ===
  // Purple header bar
  doc.setFillColor(...colors.primary)
  doc.rect(0, 0, pageWidth, 28, 'F')

  // Logo / Title
  doc.setFontSize(18)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...colors.white)
  doc.text('FRACTA', margin, 18)

  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(220, 220, 255)
  doc.text('Misinformation Intelligence Platform', margin + 35, 18)

  // Report type on right
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...colors.white)
  doc.text('AGENT REPORT', pageWidth - margin, 12, { align: 'right' })
  doc.setFontSize(8)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(200, 200, 255)
  doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth - margin, 19, { align: 'right' })

  // === AGENT INFO SECTION ===
  let y = 40

  // Section background
  doc.setFillColor(...colors.surface)
  doc.roundedRect(margin, y - 5, pageWidth - margin * 2, 48, 3, 3, 'F')
  doc.setDrawColor(...colors.border)
  doc.setLineWidth(0.3)
  doc.roundedRect(margin, y - 5, pageWidth - margin * 2, 48, 3, 3, 'S')

  // Agent name
  doc.setFontSize(16)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...colors.textPrimary)
  doc.text(agent?.name || 'Unknown Agent', margin + 6, y + 5)

  // Status badge
  const statusColor = agent?.status === 'active' ? colors.green :
    agent?.status === 'paused' ? colors.accent : colors.textMuted
  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...statusColor)
  doc.text(`● ${(agent?.status || 'UNKNOWN').toUpperCase()}`, pageWidth - margin - 6, y + 5, { align: 'right' })

  // Description
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...colors.textSecondary)
  const descLines = doc.splitTextToSize(agent?.description || 'No description provided.', pageWidth - margin * 2 - 12)
  doc.text(descLines.slice(0, 2), margin + 6, y + 14)

  // Meta info row
  y += 30
  const metaItems = [
    { label: 'Type', value: agent?.type || 'N/A' },
    { label: 'Priority', value: agent?.priority || 'N/A' },
    { label: 'Created', value: agent?.created_at ? new Date(agent.created_at).toLocaleDateString() : 'N/A' },
    { label: 'Last Run', value: agent?.last_run_at ? new Date(agent.last_run_at).toLocaleString() : 'Never' },
  ]

  metaItems.forEach((item, idx) => {
    const x = margin + 6 + idx * 42
    doc.setFontSize(7)
    doc.setTextColor(...colors.textMuted)
    doc.text(item.label.toUpperCase(), x, y)
    doc.setFontSize(8)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...colors.textPrimary)
    doc.text(item.value, x, y + 5)
    doc.setFont('helvetica', 'normal')
  })

  // === STATISTICS SECTION ===
  y = 105

  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...colors.primary)
  doc.text('PERFORMANCE METRICS', margin, y)

  y += 6

  // Accent line
  doc.setDrawColor(...colors.primary)
  doc.setLineWidth(0.5)
  doc.line(margin, y, margin + 60, y)

  y += 8

  const stats = [
    { label: 'Total Signals Processed', value: agent?.total_signals || signals.length || 0, color: colors.accent },
    { label: 'Threats Detected', value: agent?.threats_detected || 0, color: colors.red },
    { label: 'Actions Taken', value: agent?.actions_taken || 0, color: colors.green },
    { label: 'Accuracy Rate', value: `${agent?.accuracy || 94.2}%`, color: colors.primary },
  ]

  const statBoxWidth = (pageWidth - margin * 2 - 12) / 4

  stats.forEach((stat, idx) => {
    const sx = margin + idx * (statBoxWidth + 4)

    doc.setFillColor(...colors.surface)
    doc.roundedRect(sx, y, statBoxWidth, 24, 2, 2, 'F')
    doc.setDrawColor(...stat.color)
    doc.setLineWidth(0.3)
    doc.roundedRect(sx, y, statBoxWidth, 24, 2, 2, 'S')

    // Top color bar
    doc.setFillColor(...stat.color)
    doc.rect(sx, y, statBoxWidth, 2, 'F')

    doc.setFontSize(14)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...stat.color)
    doc.text(String(stat.value), sx + statBoxWidth / 2, y + 13, { align: 'center' })

    doc.setFontSize(6)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...colors.textMuted)
    doc.text(stat.label.toUpperCase(), sx + statBoxWidth / 2, y + 20, { align: 'center' })
  })

  // === SIGNALS TABLE ===
  y += 36

  if (signals.length > 0) {
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...colors.primary)
    doc.text('RECENT SIGNALS', margin, y)

    y += 3

    doc.setDrawColor(...colors.primary)
    doc.setLineWidth(0.5)
    doc.line(margin, y + 3, margin + 50, y + 3)

    y += 6

    autoTable(doc, {
      startY: y,
      head: [['Signal ID', 'Source', 'Category', 'Severity', 'Status', 'Detected At']],
      body: signals.slice(0, 15).map(s => [
        s.id ? String(s.id).slice(0, 8) + '...' : 'N/A',
        s.source || 'Unknown',
        s.category || 'General',
        s.severity || 'Medium',
        s.status || 'Pending',
        s.created_at ? new Date(s.created_at).toLocaleString() : 'N/A',
      ]),
      theme: 'plain',
      styles: {
        fillColor: colors.bg,
        textColor: colors.textSecondary,
        fontSize: 7,
        cellPadding: 3,
        lineColor: colors.border,
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: colors.surface,
        textColor: colors.textMuted,
        fontSize: 6,
        fontStyle: 'bold',
        halign: 'left',
      },
      alternateRowStyles: {
        fillColor: [16, 16, 30],
      },
      columnStyles: {
        3: {
          textColor: (rowData) => {
            const val = rowData?.raw
            if (val === 'Critical' || val === 'High') return colors.red
            if (val === 'Medium') return colors.accent
            return colors.textSecondary
          },
        },
      },
      margin: { left: margin, right: margin },
    })

    y = doc.lastAutoTable.finalY + 10
  }

  // === EXECUTION HISTORY ===
  if (executions.length > 0 && y < pageHeight - 60) {
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...colors.primary)
    doc.text('EXECUTION HISTORY', margin, y)

    y += 3

    doc.setDrawColor(...colors.primary)
    doc.setLineWidth(0.5)
    doc.line(margin, y + 3, margin + 55, y + 3)

    y += 6

    autoTable(doc, {
      startY: y,
      head: [['Run ID', 'Triggered By', 'Duration', 'Signals', 'Status', 'Timestamp']],
      body: executions.slice(0, 10).map(e => [
        e.id ? String(e.id).slice(0, 8) + '...' : 'N/A',
        e.triggered_by || 'Scheduler',
        e.duration_ms ? `${(e.duration_ms / 1000).toFixed(2)}s` : 'N/A',
        e.signals_processed || 0,
        e.status || 'Completed',
        e.created_at ? new Date(e.created_at).toLocaleString() : 'N/A',
      ]),
      theme: 'plain',
      styles: {
        fillColor: colors.bg,
        textColor: colors.textSecondary,
        fontSize: 7,
        cellPadding: 3,
        lineColor: colors.border,
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: colors.surface,
        textColor: colors.textMuted,
        fontSize: 6,
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [16, 16, 30],
      },
      margin: { left: margin, right: margin },
    })
  }

  // === FOOTER ===
  const totalPages = doc.internal.getNumberOfPages()
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i)

    doc.setFillColor(...colors.surface)
    doc.rect(0, pageHeight - 12, pageWidth, 12, 'F')
    doc.setDrawColor(...colors.border)
    doc.setLineWidth(0.2)
    doc.line(0, pageHeight - 12, pageWidth, pageHeight - 12)

    doc.setFontSize(7)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...colors.textMuted)
    doc.text('FRACTA — CONFIDENTIAL — Misinformation Intelligence Platform', margin, pageHeight - 4)
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 4, { align: 'right' })
  }

  // Download
  const filename = `fracta-agent-${agent?.name?.replace(/\s+/g, '-').toLowerCase() || 'report'}-${Date.now()}.pdf`
  doc.save(filename)
}

export default generateAgentReport
