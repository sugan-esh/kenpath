const SEGMENTS = [
  { key: 'veryLow', label: 'Very Low', range: '< 54 mg/dL', colorClass: 'is-very-low', target: '< 1%' },
  { key: 'low', label: 'Low', range: '54–69 mg/dL', colorClass: 'is-low', target: '< 4% total' },
  { key: 'inRange', label: 'In Range', range: '70–180 mg/dL', colorClass: 'is-in-range', target: '≥ 70%' },
  { key: 'high', label: 'High', range: '181–250 mg/dL', colorClass: 'is-high', target: '< 25% total' },
  { key: 'veryHigh', label: 'Very High', range: '> 250 mg/dL', colorClass: 'is-very-high', target: '< 5%' },
]

export function TimeInRangeBar({ distribution }) {
  const hasData = distribution.total > 0

  return (
    <section className="swd-card" aria-labelledby="swd-tir-title">
      <div className="swd-card__header">
        <div>
          <h2 id="swd-tir-title" className="swd-card__title">
            Time in Range (ADA Standard)
          </h2>
          <p className="swd-card__subtitle">
            Distribution of your readings against clinical glucose targets (70–180 mg/dL).
          </p>
        </div>
        {hasData && (
          <span
            className={`swd-target-pill ${distribution.inRange.percent >= 70 ? 'is-met' : ''}`}
          >
            {distribution.inRange.percent >= 70 ? 'Target met (≥ 70%)' : 'Target: ≥ 70%'}
          </span>
        )}
      </div>

      {!hasData ? (
        <div className="swd-empty-inline">
          Log readings to see your Time in Range distribution.
        </div>
      ) : (
        <>
          <div
            className="swd-tir-bar"
            role="img"
            aria-label={`Time in range: ${distribution.inRange.percent}%, below range: ${distribution.timeBelowRangePercent}%, above range: ${distribution.timeAboveRangePercent}%`}
          >
            {SEGMENTS.map((seg) => {
              const pct = distribution[seg.key].percent
              if (pct <= 0) return null
              return (
                <div
                  key={seg.key}
                  className={`swd-tir-bar__seg ${seg.colorClass}`}
                  style={{ width: `${pct}%` }}
                  title={`${seg.label} (${seg.range}): ${pct}% (${distribution[seg.key].count} reading${distribution[seg.key].count === 1 ? '' : 's'})`}
                />
              )
            })}
          </div>

          <div className="swd-tir-legend">
            {SEGMENTS.map((seg) => {
              const item = distribution[seg.key]
              return (
                <div key={seg.key} className="swd-tir-legend__item">
                  <div className="swd-tir-legend__top">
                    <span className={`swd-tir-swatch ${seg.colorClass}`} aria-hidden="true" />
                    <span className="swd-tir-legend__label">{seg.label}</span>
                  </div>
                  <p className="swd-tir-legend__value">
                    {item.percent}%{' '}
                    <span>({item.count})</span>
                  </p>
                  <p className="swd-tir-legend__meta">
                    {seg.range} · goal {seg.target}
                  </p>
                </div>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}

export default TimeInRangeBar
