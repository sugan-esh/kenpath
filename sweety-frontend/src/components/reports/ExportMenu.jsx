import { useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
} from 'lucide-react'

export function ExportMenu({
  disabled = false,
  exportingFormat = null,
  periodLabel = '',
  onExportPdf,
  onExportCsv,
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const isBusy = Boolean(exportingFormat)
  const buttonDisabled = disabled || isBusy

  const handleSelect = (callback) => {
    setOpen(false)
    callback()
  }

  return (
    <div ref={containerRef} className="swrep-export">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        disabled={buttonDisabled}
        aria-haspopup="menu"
        aria-expanded={open}
        title={
          disabled
            ? 'No readings in the selected period to export'
            : `Export ${periodLabel}`
        }
        className="swrep-btn swrep-btn--primary"
      >
        {isBusy ? (
          <Loader2 size={16} className="swrep-spinner" aria-hidden="true" />
        ) : (
          <Download size={16} strokeWidth={2} aria-hidden="true" />
        )}
        <span>
          {exportingFormat === 'pdf'
            ? 'Exporting PDF...'
            : exportingFormat === 'csv'
              ? 'Exporting CSV...'
              : 'Export'}
        </span>
        {!isBusy && (
          <ChevronDown
            size={15}
            className={`swrep-export__chevron ${open ? 'is-open' : ''}`}
            aria-hidden="true"
          />
        )}
      </button>

      {open && (
        <div
          className="swrep-export-menu"
          role="menu"
          aria-label="Export report options"
        >
          <div className="swrep-export-menu__header">
            Export selected period
            {periodLabel && <span>{periodLabel}</span>}
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => handleSelect(onExportPdf)}
            className="swrep-export-item swrep-export-item--primary"
          >
            <span className="swrep-export-item__icon" aria-hidden="true">
              <FileText size={17} />
            </span>
            <span className="swrep-export-item__copy">
              <span className="swrep-export-item__title">
                PDF Report <span className="swrep-badge">Recommended</span>
              </span>
              <span className="swrep-export-item__desc">
                Formatted summary & table for sharing
              </span>
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => handleSelect(onExportCsv)}
            className="swrep-export-item"
          >
            <span className="swrep-export-item__icon" aria-hidden="true">
              <FileSpreadsheet size={17} />
            </span>
            <span className="swrep-export-item__copy">
              <span className="swrep-export-item__title">CSV Readings</span>
              <span className="swrep-export-item__desc">
                Raw data for Excel & spreadsheets
              </span>
            </span>
          </button>
        </div>
      )}
    </div>
  )
}

export default ExportMenu
