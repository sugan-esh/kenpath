import { TrendingUp } from 'lucide-react'
import { formatShortDate } from '../../constants/readings.js'

function formatAxisLabel(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function GlucoseTrendChart({ dailyTrend }) {
  const hasPoints = dailyTrend.length > 0

  if (!hasPoints) {
    return (
      <section className="swrep-card" aria-labelledby="swrep-trend-title">
        <div className="swrep-card__header">
          <div>
            <h2 id="swrep-trend-title" className="swrep-card__title">
              Daily Average Trend
            </h2>
            <p className="swrep-card__subtitle">
              Track how your daily glucose averages change across this period.
            </p>
          </div>
          <span className="swrep-card__icon" aria-hidden="true">
            <TrendingUp size={18} />
          </span>
        </div>

        <div className="swrep-chart-empty">
          No trend data to display for this period.
        </div>
      </section>
    )
  }

  const width = 760
  const height = 220
  const padLeft = 48
  const padRight = 24
  const padTop = 20
  const padBottom = 36
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const values = dailyTrend.map((d) => d.average)
  const rawMin = Math.min(...values)
  const rawMax = Math.max(...values)
  const yMin = Math.max(40, Math.floor((rawMin - 15) / 10) * 10)
  const yMax = Math.min(600, Math.ceil((rawMax + 15) / 10) * 10)
  const ySpan = Math.max(20, yMax - yMin)

  const getX = (index) => {
    if (dailyTrend.length === 1) return padLeft + innerW / 2
    return padLeft + (index / (dailyTrend.length - 1)) * innerW
  }

  const getY = (value) => padTop + innerH - ((value - yMin) / ySpan) * innerH

  const points = dailyTrend.map((point, index) => ({
    ...point,
    x: getX(index),
    y: getY(point.average),
  }))

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ')

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : ''

  const yTicks = [yMin, Math.round(yMin + ySpan / 2), yMax]

  const xLabelIndices =
    points.length <= 5
      ? points.map((_, idx) => idx)
      : [0, Math.floor((points.length - 1) / 2), points.length - 1]

  return (
    <section className="swrep-card" aria-labelledby="swrep-trend-title">
      <div className="swrep-card__header">
        <div>
          <h2 id="swrep-trend-title" className="swrep-card__title">
            Daily Average Trend
          </h2>
          <p className="swrep-card__subtitle">
            Average blood glucose (mg/dL) across logged days in this period.
          </p>
        </div>
        <span className="swrep-card__icon" aria-hidden="true">
          <TrendingUp size={18} />
        </span>
      </div>

      <div className="swrep-chart-wrap">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="swrep-chart-svg"
          role="img"
          aria-label="Line chart showing daily average glucose values in mg/dL"
        >
          {yTicks.map((tick) => {
            const y = getY(tick)
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#DCE9E3"
                  strokeDasharray={tick === yMin ? undefined : '4 5'}
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#71857E"
                >
                  {tick}
                </text>
              </g>
            )
          })}

          {areaPath && <path d={areaPath} fill="#A7DCCB" fillOpacity="0.28" />}
          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="#176B5B"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map((pt) => (
            <g key={pt.date}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r="4.5"
                fill="#FFFFFF"
                stroke="#176B5B"
                strokeWidth="2.3"
              >
                <title>
                  {`${formatShortDate(pt.date)}: ${pt.average} mg/dL avg (${pt.count} reading${pt.count === 1 ? '' : 's'}, range ${pt.min}–${pt.max})`}
                </title>
              </circle>
            </g>
          ))}

          {xLabelIndices.map((idx) => {
            const pt = points[idx]
            return (
              <text
                key={pt.date}
                x={pt.x}
                y={height - 10}
                textAnchor="middle"
                fontSize="11"
                fill="#71857E"
              >
                {formatAxisLabel(pt.date)}
              </text>
            )
          })}
        </svg>
      </div>
    </section>
  )
}

export default GlucoseTrendChart
