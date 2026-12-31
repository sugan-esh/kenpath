const reportService = require('../services/reportService')
const reportExportService = require('../services/reportExportService')
const userService = require('../services/userService')
const { validateReportQuery } = require('../validators/reportValidator')

async function getReport(req, res) {
  const validation = validateReportQuery(req.query)
  if (!validation.isValid) {
    return res.status(400).json({
      message: Object.values(validation.errors)[0],
      errors: validation.errors,
    })
  }

  const report = await reportService.generateReportData({
    userId: req.user.id,
    period: validation.period,
  })

  return res.status(200).json(report)
}

async function exportCsv(req, res) {
  const validation = validateReportQuery(req.query)
  if (!validation.isValid) {
    return res.status(400).json({
      message: Object.values(validation.errors)[0],
      errors: validation.errors,
    })
  }

  const report = await reportService.generateReportData({
    userId: req.user.id,
    period: validation.period,
  })

  if (report.readings.length === 0) {
    return res.status(404).json({
      message: 'No readings found for the selected period to export.',
    })
  }

  const csvContent = reportExportService.buildCsvReport(report)
  const filename = `sweety-readings-${validation.period.fileSlug}.csv`

  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  return res.status(200).send(csvContent)
}

async function exportPdf(req, res) {
  const validation = validateReportQuery(req.query)
  if (!validation.isValid) {
    return res.status(400).json({
      message: Object.values(validation.errors)[0],
      errors: validation.errors,
    })
  }

  const [report, user] = await Promise.all([
    reportService.generateReportData({
      userId: req.user.id,
      period: validation.period,
    }),
    userService.getUserProfileById(req.user.id),
  ])

  if (report.readings.length === 0) {
    return res.status(404).json({
      message: 'No readings found for the selected period to export.',
    })
  }

  const pdfBuffer = await reportExportService.buildPdfReportBuffer(report, user)
  const filename = `sweety-report-${validation.period.fileSlug}.pdf`

  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  res.setHeader('Content-Length', pdfBuffer.length)
  return res.status(200).send(pdfBuffer)
}

module.exports = {
  getReport,
  exportCsv,
  exportPdf,
}
