import { TIME_SLOT_MAP } from '../../constants/readings.js'

export function SlotPatternChart({ slotPatterns }) {
  const hasAny = slotPatterns.some((s) => s.count > 0)

  const width = 620
  const height = 220
  const padLeft = 48
  const padRight = 24
  const padTop = 22
  const padBottom = 42
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const maxObserved = Math.max(
    220,
    ...slotPatterns.filter((s) => s.max !== null).map((s) => s.max),
  )
  const yMin = 40
  const yMax = Math.min(600, Math.ceil((maxObserved + 20) / 20) * 20)
  const ySpan = yMax - yMin

  const getY = (val) => padTop + innerH - ((val - yMin) / ySpan) * innerH
  const slotWidth = innerW / slotPatterns.length

  const yTargetLow = getY(70)
  const yTargetHigh = getY(180)
  const yTicks = [yMin, 70, 180, yMax].filter(
    (v, idx, arr) => v >= yMin && v <= yMax && arr.indexOf(v) === idx,
  )

  return (
    <section className="swd-card" aria-labelledby="swd-agp-title">
      <div className="swd-card__header">
        <div>
          <h2 id="swd-agp-title" className="swd-card__title">
            Time-of-Day Pattern (AGP View)
          </h2>
          <p className="swd-card__subtitle">
            Median, interquartile band (25th–75th), and min–max spread per reading slot.
          </p>
        </div>
      </div>

      {!hasAny ? (
        <div className="swd-empty-inline">
          Log readings across daily slots to visualize your time-of-day glucose profile.
        </div>
      ) : (
        <div className="swd-chart-wrap">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="swd-chart-svg"
            role="img"
            aria-label="Box-plot style chart showing glucose distribution across Morning, After breakfast, After lunch, and After dinner slots"
          >
            {/* Target band 70–180 mg/dL */}
            <rect
              x={padLeft}
              y={yTargetHigh}
              width={innerW}
              height={Math.max(0, yTargetLow - yTargetHigh)}
              fill="#E8F5F0"
            />

            {yTicks.map((tick) => {
              const y = getY(tick)
              const isBoundary = tick === 70 || tick === 180
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke={isBoundary ? '#176B5B' : '#DCE9E3'}
                    strokeOpacity={isBoundary ? 0.45 : 1}
                    strokeDasharray={isBoundary ? '5 4' : undefined}
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fontWeight={isBoundary ? '600' : '400'}
                    fill={isBoundary ? '#176B5B' : '#71857E'}
                  >
                    {tick}
                  </text>
                </g>
              )
            })}

            {slotPatterns.map((slot, index) => {
              const cx = padLeft + slotWidth * index + slotWidth / 2
              const meta = TIME_SLOT_MAP[slot.timeSlot]
              const shortLabel = meta?.shortLabel || slot.label

              if (slot.count === 0) {
                return (
                  <g key={slot.timeSlot}>
                    <text
                      x={cx}
                      y={padTop + innerH / 2}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#93A6A0"
                    >
                      No data
                    </text>
                    <text
                      x={cx}
                      y={height - 14}
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight="500"
                      fill="#71857E"
                    >
                      {shortLabel}
                    </text>
                  </g>
                )
              }

              const yMinPx = getY(slot.min)
              const yMaxPx = getY(slot.max)
              const yQ1Px = getY(slot.q1)
              const yQ3Px = getY(slot.q3)
              const yMedPx = getY(slot.median)
              const boxW = 36

              return (
                <g key={slot.timeSlot}>
                  <title>
                    {`${slot.label}: median ${slot.median} mg/dL, avg ${slot.average} mg/dL, range ${slot.min}–${slot.max} mg/dL (n=${slot.count})`}
                  </title>
                  {/* Min–max whisker */}
                  <line
                    x1={cx}
                    y1={yMaxPx}
                    x2={cx}
                    y2={yMinPx}
                    stroke="#176B5B"
                    strokeWidth="2"
                    strokeOpacity="0.55"
                  />
                  <line
                    x1={cx - 8}
                    y1={yMaxPx}
                    x2={cx + 8}
                    y2={yMaxPx}
                    stroke="#176B5B"
                    strokeWidth="1.8"
                  />
                  <line
                    x1={cx - 8}
                    y1={yMinPx}
                    x2={cx + 8}
                    y2={yMinPx}
                    stroke="#176B5B"
                    strokeWidth="1.8"
                  />
                  {/* Interquartile box */}
                  <rect
                    x={cx - boxW / 2}
                    y={yQ3Px}
                    width={boxW}
                    height={Math.max(4, yQ1Px - yQ3Px)}
                    rx="6"
                    fill="#A7DCCB"
                    fillOpacity="0.72"
                    stroke="#176B5B"
                    strokeWidth="1.5"
                  />
                  {/* Median dot */}
                  <circle
                    cx={cx}
                    cy={yMedPx}
                    r="5"
                    fill="#176B5B"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x={cx}
                    y={height - 14}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="600"
                    fill="#183B35"
                  >
                    {shortLabel}
                  </text>
                  <text
                    x={cx}
                    y={height - 1}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#71857E"
                  >
                    n={slot.count}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      )}
    </section>
  )
}

export default SlotPatternChart
