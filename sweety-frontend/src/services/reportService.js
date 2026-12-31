import { apiClient } from '../api/auth.js'

function parseFilename(contentDisposition, fallback) {
  if (!contentDisposition) return fallback
  const match = /filename="?([^";]+)"?/i.exec(contentDisposition)
  return match?.[1] || fallback
}

async function parseBlobError(error, fallbackMessage) {
  const data = error?.response?.data
  if (data instanceof Blob) {
    try {
      const text = await data.text()
      const parsed = JSON.parse(text)
      if (parsed?.message) return parsed.message
    } catch {
      return fallbackMessage
    }
  }
  return error?.response?.data?.message || fallbackMessage
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function fetchGlucoseReport(params) {
  const response = await apiClient.get('/reports', { params })
  return response.data
}

export async function downloadReportPdf(params, fallbackSlug = 'report') {
  try {
    const response = await apiClient.get('/reports/export/pdf', {
      params,
      responseType: 'blob',
    })
    const filename = parseFilename(
      response.headers['content-disposition'],
      `sweety-report-${fallbackSlug}.pdf`,
    )
    const blob = new Blob([response.data], { type: 'application/pdf' })
    triggerDownload(blob, filename)
    return filename
  } catch (error) {
    throw new Error(await parseBlobError(error, 'Failed to export PDF report.'), {
      cause: error,
    })
  }
}

export async function downloadReportCsv(params, fallbackSlug = 'readings') {
  try {
    const response = await apiClient.get('/reports/export/csv', {
      params,
      responseType: 'blob',
    })
    const filename = parseFilename(
      response.headers['content-disposition'],
      `sweety-readings-${fallbackSlug}.csv`,
    )
    const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8' })
    triggerDownload(blob, filename)
    return filename
  } catch (error) {
    throw new Error(await parseBlobError(error, 'Failed to export CSV readings.'), {
      cause: error,
    })
  }
}
