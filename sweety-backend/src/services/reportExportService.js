const PDFDocument = require('pdfkit')
const { formatReadableDate } = require('../validators/reportValidator')

const COLORS = {
  mint: '#E8F5F0',
  white: '#FFFFFF',
  primary: '#176B5B',
  text: '#183B35',
  muted: '#71857E',
  border: '#DCE9E3',
  rowAlt: '#F8FCF9',
}

function escapeCsvCell(value) {
  let str = value === null || value === undefined ? '' : String(value)
  // Guard against spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function buildCsvReport(report) {
  const headers = ['Date', 'Time Slot', 'Slot Code', 'Glucose Value', 'Unit']
  const lines = [headers.map(escapeCsvCell).join(',')]

  for (const reading of report.readings) {
    lines.push(
      [
        reading.readingDate,
        reading.timeSlotLabel,
        reading.timeSlot,
        reading.value,
        reading.unit || 'mg/dL',
      ]
        .map(escapeCsvCell)
        .join(','),
    )
  }

  // UTF-8 BOM ensures Excel opens accented characters and headers cleanly
  return `\uFEFF${lines.join('\r\n')}\r\n`
}

function buildPdfReportBuffer(report, user) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 44,
      bufferPages: true,
      info: {
        Title: `Sweety Glucose Report - ${report.period.label}`,
        Author: 'Sweety – Blood Glucose Tracker',
        Subject: `Blood glucose report for ${report.period.startDate} to ${report.period.endDate}`,
      },
    })

    const chunks = []
    doc.on('data', (chunk) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    const pageWidth = doc.page.width
    const contentWidth = pageWidth - doc.page.margins.left - doc.page.margins.right
    const leftX = doc.page.margins.left

    // Header band
    doc.rect(leftX, 44, contentWidth, 74).fillAndStroke(COLORS.mint, COLORS.border)
    doc.rect(leftX, 44, 6, 74).fill(COLORS.primary)

    doc
      .fillColor(COLORS.primary)
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('SWEETY · BLOOD GLUCOSE TRACKER', leftX + 20, 56)

    doc
      .fillColor(COLORS.text)
      .font('Helvetica-Bold')
      .fontSize(20)
      .text('Glucose Report', leftX + 20, 71)

    doc
      .fillColor(COLORS.muted)
      .font('Helvetica')
      .fontSize(10)
      .text(
        `${report.period.label} (${report.period.startDate} to ${report.period.endDate})`,
        leftX + 20,
        96,
      )

    const generatedAt = new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

    doc
      .fillColor(COLORS.text)
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(user?.fullName || user?.name || 'Account Holder', leftX + contentWidth - 210, 58, {
        width: 194,
        align: 'right',
      })
    doc
      .fillColor(COLORS.muted)
      .font('Helvetica')
      .fontSize(8.5)
      .text(user?.email || '', leftX + contentWidth - 210, 73, {
        width: 194,
        align: 'right',
      })
    doc.text(`Generated: ${generatedAt}`, leftX + contentWidth - 210, 96, {
      width: 194,
      align: 'right',
    })

    let y = 136

    // Summary stat cards (4 columns)
    const gap = 10
    const cardW = (contentWidth - gap * 3) / 4
    const cardH = 66
    const stats = [
      {
        label: 'AVERAGE GLUCOSE',
        value: report.summary.average !== null ? `${report.summary.average} mg/dL` : '—',
        sub: `${report.period.daysCount} day(s) in range`,
      },
      {
        label: 'LOWEST READING',
        value: report.summary.min !== null ? `${report.summary.min} mg/dL` : '—',
        sub: report.summary.lowestReading
          ? formatReadableDate(report.summary.lowestReading.readingDate)
          : 'No data',
      },
      {
        label: 'HIGHEST READING',
        value: report.summary.max !== null ? `${report.summary.max} mg/dL` : '—',
        sub: report.summary.highestReading
          ? formatReadableDate(report.summary.highestReading.readingDate)
          : 'No data',
      },
      {
        label: 'TOTAL READINGS',
        value: `${report.summary.totalReadings} / ${report.summary.expectedReadings}`,
        sub: `${report.summary.completionRate}% logged`,
      },
    ]

    stats.forEach((stat, idx) => {
      const cx = leftX + idx * (cardW + gap)
      doc.roundedRect(cx, y, cardW, cardH, 6).fillAndStroke(COLORS.white, COLORS.border)
      doc
        .fillColor(COLORS.muted)
        .font('Helvetica-Bold')
        .fontSize(6.8)
        .text(stat.label, cx + 10, y + 11, { width: cardW - 20 })
      doc
        .fillColor(COLORS.primary)
        .font('Helvetica-Bold')
        .fontSize(13.5)
        .text(stat.value, cx + 10, y + 26, { width: cardW - 20 })
      doc
        .fillColor(COLORS.muted)
        .font('Helvetica')
        .fontSize(7.5)
        .text(stat.sub, cx + 10, y + 47, { width: cardW - 20 })
    })

    y += cardH + 22

    // Time slot breakdown
    doc
      .fillColor(COLORS.text)
      .font('Helvetica-Bold')
      .fontSize(12)
      .text('Time Slot Summary', leftX, y)
    y += 18

    const slotCols = [
      { key: 'label', title: 'Time Slot', width: contentWidth * 0.44, align: 'left' },
      { key: 'count', title: 'Count', width: contentWidth * 0.14, align: 'right' },
      { key: 'average', title: 'Average', width: contentWidth * 0.14, align: 'right' },
      { key: 'min', title: 'Lowest', width: contentWidth * 0.14, align: 'right' },
      { key: 'max', title: 'Highest', width: contentWidth * 0.14, align: 'right' },
    ]

    const drawTableHeader = (columns, topY) => {
      doc.rect(leftX, topY, contentWidth, 24).fillAndStroke(COLORS.mint, COLORS.border)
      let x = leftX
      columns.forEach((col) => {
        doc
          .fillColor(COLORS.text)
          .font('Helvetica-Bold')
          .fontSize(8.2)
          .text(col.title, x + 8, topY + 8, {
            width: col.width - 16,
            align: col.align,
          })
        x += col.width
      })
      return topY + 24
    }

    y = drawTableHeader(slotCols, y)

    report.slotBreakdown.forEach((slot, idx) => {
      const rowBg = idx % 2 === 1 ? COLORS.rowAlt : COLORS.white
      doc.rect(leftX, y, contentWidth, 22).fillAndStroke(rowBg, COLORS.border)
      let x = leftX
      const rowValues = {
        label: slot.label,
        count: String(slot.count),
        average: slot.average !== null ? `${slot.average} mg/dL` : '—',
        min: slot.min !== null ? `${slot.min} mg/dL` : '—',
        max: slot.max !== null ? `${slot.max} mg/dL` : '—',
      }
      slotCols.forEach((col) => {
        doc
          .fillColor(col.key === 'average' && slot.average !== null ? COLORS.primary : COLORS.text)
          .font(col.key === 'label' || col.key === 'average' ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(8.5)
          .text(rowValues[col.key], x + 8, y + 7, {
            width: col.width - 16,
            align: col.align,
          })
        x += col.width
      })
      y += 22
    })

    y += 22

    // Detailed Readings Table
    const readingCols = [
      { key: 'date', title: 'Date', width: contentWidth * 0.28, align: 'left' },
      { key: 'slot', title: 'Time Slot', width: contentWidth * 0.42, align: 'left' },
      { key: 'value', title: 'Glucose Value', width: contentWidth * 0.3, align: 'right' },
    ]

    doc
      .fillColor(COLORS.text)
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(`Detailed Readings (${report.readings.length})`, leftX, y)
    y += 18

    if (report.readings.length === 0) {
      doc.roundedRect(leftX, y, contentWidth, 48, 6).fillAndStroke(COLORS.rowAlt, COLORS.border)
      doc
        .fillColor(COLORS.muted)
        .font('Helvetica')
        .fontSize(9.5)
        .text('No blood glucose readings were recorded during this period.', leftX, y + 19, {
          width: contentWidth,
          align: 'center',
        })
    } else {
      y = drawTableHeader(readingCols, y)
      const bottomLimit = doc.page.height - doc.page.margins.bottom - 34

      report.readings.forEach((reading, idx) => {
        if (y + 22 > bottomLimit) {
          doc.addPage()
          y = doc.page.margins.top
          y = drawTableHeader(readingCols, y)
        }

        const rowBg = idx % 2 === 1 ? COLORS.rowAlt : COLORS.white
        doc.rect(leftX, y, contentWidth, 21).fillAndStroke(rowBg, COLORS.border)
        let x = leftX
        const vals = {
          date: formatReadableDate(reading.readingDate),
          slot: reading.timeSlotLabel,
          value: `${reading.value} mg/dL`,
        }
        readingCols.forEach((col) => {
          doc
            .fillColor(col.key === 'value' ? COLORS.primary : COLORS.text)
            .font(col.key === 'value' ? 'Helvetica-Bold' : 'Helvetica')
            .fontSize(8.5)
            .text(vals[col.key], x + 8, y + 6, {
              width: col.width - 16,
              align: col.align,
            })
          x += col.width
        })
        y += 21
      })
    }

    // Footer + page numbers across all buffered pages
    const pageRange = doc.bufferedPageRange()
    for (let i = 0; i < pageRange.count; i += 1) {
      doc.switchToPage(pageRange.start + i)
      const footerY = doc.page.height - 34
      doc
        .fillColor(COLORS.muted)
        .font('Helvetica')
        .fontSize(7.5)
        .text(
          'Sweety Blood Glucose Report · For personal tracking and clinician sharing only. Not medical advice.',
          leftX,
          footerY,
          { width: contentWidth - 80, align: 'left' },
        )
      doc.text(`Page ${i + 1} of ${pageRange.count}`, leftX + contentWidth - 80, footerY, {
        width: 80,
        align: 'right',
      })
    }

    doc.end()
  })
}

module.exports = {
  escapeCsvCell,
  buildCsvReport,
  buildPdfReportBuffer,
}
