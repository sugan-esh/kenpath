function roundOne(val) {
  return Math.round(val * 10) / 10
}

function generateInsights(snapshot) {
  const {
    window,
    stats,
    previousStats,
    averageDelta,
    distribution,
    slotPatterns,
    weekdayVsWeekend,
    safetyAlerts,
    currentReadings,
  } = snapshot

  const insights = []

  // No data yet
  if (stats.count === 0) {
    return {
      insights: [
        {
          id: 'no-data',
          category: 'getting-started',
          priority: 'info',
          confidence: 'low',
          title: 'Start logging to unlock trend insights',
          explanation: `No readings were recorded between ${window.startDate} and ${window.endDate}. Once you log a few days of readings, Sweety will summarize your patterns, time-in-range progress, and post-meal trends here.`,
          evidence: '0 readings found in selected window.',
          suggestion:
            'Try logging Morning (fasting) and at least one post-meal reading each day for the clearest patterns.',
        },
      ],
      quickQuestions: buildQuickQuestions(snapshot),
      clinicianSummary: `Sweety Glucose Summary (${window.startDate} to ${window.endDate})\nNo readings recorded during this period.`,
    }
  }

  // 1. Deterministic safety insights always come first
  for (const alert of safetyAlerts) {
    insights.push({
      id: alert.id,
      category: 'safety',
      priority: alert.severity === 'critical' ? 'high' : 'attention',
      confidence: 'high',
      title: alert.title,
      explanation: alert.message,
      evidence: `${alert.count} reading(s) triggered the safety threshold (${alert.latestReading.value} mg/dL on ${alert.latestReading.readingDate}).`,
      suggestion:
        'Discuss these out-of-range values with your healthcare professional. Do not change medications based on app insights alone.',
    })
  }

  // 2. Time in Range (ADA target: >= 70% within 70–180 mg/dL)
  const tir = distribution.inRange.percent
  if (tir >= 70) {
    insights.push({
      id: 'tir-strong',
      category: 'time-in-range',
      priority: 'positive',
      confidence: window.confidence,
      title: `Strong Time in Range (${tir}%)`,
      explanation: `Over the past ${window.days} days, ${distribution.inRange.count} of ${stats.count} readings (${tir}%) stayed within the standard 70–180 mg/dL target range — meeting the ADA general target of 70% or higher.`,
      evidence: `70–180 mg/dL: ${tir}% · Below 70: ${distribution.timeBelowRangePercent}% · Above 180: ${distribution.timeAboveRangePercent}%`,
      suggestion:
        'Notice what routines felt consistent during this window so you can keep repeating what works.',
    })
  } else {
    insights.push({
      id: 'tir-opportunity',
      category: 'time-in-range',
      priority: 'attention',
      confidence: window.confidence,
      title: `Time in Range is ${tir}% (target ≥ 70%)`,
      explanation: `${distribution.inRange.count} of ${stats.count} readings (${tir}%) fell within 70–180 mg/dL over the past ${window.days} days. Most readings outside range were ${
        distribution.timeAboveRangePercent >= distribution.timeBelowRangePercent
          ? 'above 180 mg/dL'
          : 'below 70 mg/dL'
      }.`,
      evidence: `In range: ${tir}% · Below 70: ${distribution.timeBelowRangePercent}% · Above 180: ${distribution.timeAboveRangePercent}%`,
      suggestion:
        'Check which daily time slot contributed the most out-of-range values in the Time Slot Breakdown on your Dashboard.',
    })
  }

  // 3. Period-over-period trend
  if (averageDelta !== null && previousStats.count >= 3) {
    if (Math.abs(averageDelta) <= 4) {
      insights.push({
        id: 'trend-steady',
        category: 'trend',
        priority: 'positive',
        confidence: window.confidence,
        title: 'Your average glucose held steady',
        explanation: `Your average of ${stats.average} mg/dL is closely aligned with the previous ${window.days}-day period (${previousStats.average} mg/dL).`,
        evidence: `Current: ${stats.average} mg/dL (${stats.count} readings) vs Previous: ${previousStats.average} mg/dL (${previousStats.count} readings).`,
        suggestion:
          'Consistent averages are helpful when tracking long-term habits and preparing notes for checkups.',
      })
    } else if (averageDelta < 0) {
      insights.push({
        id: 'trend-down',
        category: 'trend',
        priority: distribution.timeBelowRangePercent >= 4 ? 'attention' : 'positive',
        confidence: window.confidence,
        title: `Average glucose decreased by ${Math.abs(averageDelta)} mg/dL`,
        explanation: `Your average shifted from ${previousStats.average} mg/dL in the prior ${window.days}-day window to ${stats.average} mg/dL in this period.`,
        evidence: `Delta: ${averageDelta} mg/dL · Below 70 mg/dL: ${distribution.timeBelowRangePercent}%.`,
        suggestion:
          distribution.timeBelowRangePercent >= 4
            ? 'Lower averages are positive only alongside minimal lows — pay attention to any readings below 70 mg/dL.'
            : 'If this downward shift aligns with your goals, keep noting the habits that supported it.',
      })
    } else {
      insights.push({
        id: 'trend-up',
        category: 'trend',
        priority: 'attention',
        confidence: window.confidence,
        title: `Average glucose rose by ${averageDelta} mg/dL`,
        explanation: `We noticed your average moved from ${previousStats.average} mg/dL to ${stats.average} mg/dL compared with the previous ${window.days}-day period.`,
        evidence: `Delta: +${averageDelta} mg/dL · Current window: ${stats.count} readings.`,
        suggestion:
          'Consider whether meal timing, stress, sleep, or activity differed recently and export a report if you plan to review it with your clinician.',
      })
    }
  }

  // 4. Highest average time slot & post-meal rise vs fasting
  const populatedSlots = slotPatterns.filter((s) => s.count >= 2)
  if (populatedSlots.length >= 2) {
    const highestSlot = [...populatedSlots].sort((a, b) => b.average - a.average)[0]
    const morningSlot = slotPatterns.find((s) => s.timeSlot === 'MORNING')
    const postMealSlots = populatedSlots.filter((s) => s.timeSlot !== 'MORNING')

    if (highestSlot.average >= stats.average + 10) {
      insights.push({
        id: 'slot-peak',
        category: 'pattern',
        priority: 'info',
        confidence: highestSlot.count >= 4 ? window.confidence : 'low',
        title: `${highestSlot.label} tends to be your highest slot`,
        explanation: `Your ${highestSlot.label.toLowerCase()} readings averaged ${highestSlot.average} mg/dL — ${roundOne(highestSlot.average - stats.average)} mg/dL above your overall window average of ${stats.average} mg/dL.`,
        evidence: `${highestSlot.label}: avg ${highestSlot.average} mg/dL (range ${highestSlot.min}–${highestSlot.max} mg/dL across ${highestSlot.count} readings).`,
        suggestion:
          'Reviewing meal composition or light post-meal movement around this slot may help smooth recurring peaks.',
      })
    }

    if (morningSlot && morningSlot.count >= 2 && postMealSlots.length > 0) {
      const postMealValues = currentReadings
        .filter((r) => r.timeSlot !== 'MORNING')
        .map((r) => r.value)
      if (postMealValues.length >= 2) {
        const postMealAvg = roundOne(
          postMealValues.reduce((acc, v) => acc + v, 0) / postMealValues.length,
        )
        const rise = roundOne(postMealAvg - morningSlot.average)
        if (rise >= 50) {
          insights.push({
            id: 'post-meal-rise',
            category: 'pattern',
            priority: 'attention',
            confidence: window.confidence,
            title: `Noticeable post-meal rise (+${rise} mg/dL vs fasting)`,
            explanation: `Your post-meal readings averaged ${postMealAvg} mg/dL compared to a morning fasting average of ${morningSlot.average} mg/dL.`,
            evidence: `Morning avg: ${morningSlot.average} mg/dL · Post-meal avg: ${postMealAvg} mg/dL.`,
            suggestion:
              'Small adjustments like pairing carbohydrates with protein/fiber or a 10–15 minute walk after meals are commonly discussed with clinicians.',
          })
        }
      }
    }
  }

  // 5. Glycemic variability (CV% target: < 36%)
  if (stats.count >= 6 && stats.cvPercent !== null) {
    if (stats.cvPercent < 36) {
      insights.push({
        id: 'variability-stable',
        category: 'stability',
        priority: 'positive',
        confidence: window.confidence,
        title: `Steady day-to-day stability (CV ${stats.cvPercent}%)`,
        explanation: `Your Coefficient of Variation (CV) is ${stats.cvPercent}%, which is below the commonly referenced 36% threshold indicating fewer sharp swings between readings.`,
        evidence: `Mean: ${stats.average} mg/dL · Std dev: ${stats.stdDev} mg/dL across ${stats.count} readings.`,
        suggestion:
          'Stable readings often reflect steady daily routines — keep logging regularly to maintain visibility.',
      })
    } else {
      insights.push({
        id: 'variability-elevated',
        category: 'stability',
        priority: 'attention',
        confidence: window.confidence,
        title: `Elevated reading variability (CV ${stats.cvPercent}%)`,
        explanation: `Your Coefficient of Variation is ${stats.cvPercent}% (above the 36% reference threshold), meaning your readings fluctuated across a wide range (${stats.min}–${stats.max} mg/dL).`,
        evidence: `Range: ${stats.min}–${stats.max} mg/dL · Std dev: ${stats.stdDev} mg/dL.`,
        suggestion:
          'Comparing low and high days side-by-side in the Reports tab can help identify what drove larger swings.',
      })
    }
  }

  // 6. Weekday vs Weekend pattern
  if (weekdayVsWeekend.weekday.count >= 3 && weekdayVsWeekend.weekend.count >= 3) {
    const diff = roundOne(
      weekdayVsWeekend.weekend.average - weekdayVsWeekend.weekday.average,
    )
    if (Math.abs(diff) >= 12) {
      insights.push({
        id: 'weekend-pattern',
        category: 'pattern',
        priority: 'info',
        confidence: 'moderate',
        title:
          diff > 0
            ? `Weekend readings averaged ${diff} mg/dL higher`
            : `Weekday readings averaged ${Math.abs(diff)} mg/dL higher`,
        explanation: `Weekdays averaged ${weekdayVsWeekend.weekday.average} mg/dL (${weekdayVsWeekend.weekday.count} readings) compared to ${weekdayVsWeekend.weekend.average} mg/dL (${weekdayVsWeekend.weekend.count} readings) on weekends.`,
        evidence: `Weekday avg: ${weekdayVsWeekend.weekday.average} mg/dL · Weekend avg: ${weekdayVsWeekend.weekend.average} mg/dL.`,
        suggestion:
          'Schedule shifts, sleep patterns, and meal timing between weekdays and weekends are common contributors.',
      })
    }
  }

  // 7. Logging consistency & data coverage
  if (window.coveragePercent < 50) {
    const leastLogged = [...slotPatterns].sort((a, b) => a.count - b.count)[0]
    insights.push({
      id: 'logging-consistency',
      category: 'habits',
      priority: 'info',
      confidence: 'high',
      title: `Data coverage is ${window.coveragePercent}% — more logs improve accuracy`,
      explanation: `You logged ${stats.count} of ${window.expectedReadings} possible slots in the past ${window.days} days. Your least-logged slot was ${leastLogged.label} (${leastLogged.count} reading${leastLogged.count === 1 ? '' : 's'}).`,
      evidence: `${stats.count} logged · ${leastLogged.label}: ${leastLogged.count}/${window.days} days.`,
      suggestion:
        'Logging a quick reading right after a meal helps build reliable trend confidence and GMI estimates.',
    })
  }

  const clinicianSummary = buildClinicianSummary(snapshot)

  return {
    insights,
    quickQuestions: buildQuickQuestions(snapshot),
    clinicianSummary,
  }
}

function buildQuickQuestions(snapshot) {
  const { window, stats, distribution, slotPatterns, averageDelta, previousStats } =
    snapshot
  const hasData = stats.count > 0

  const populatedSlots = slotPatterns.filter((s) => s.count > 0)
  const highestSlot = populatedSlots.length
    ? [...populatedSlots].sort((a, b) => b.average - a.average)[0]
    : null
  const morningSlot = slotPatterns.find((s) => s.timeSlot === 'MORNING')
  const postMealSlots = populatedSlots.filter((s) => s.timeSlot !== 'MORNING')

  return [
    {
      id: 'q-highest-slot',
      question: 'Which time slot is highest on average?',
      answer: !hasData
        ? 'No readings are logged in this window yet, so no slot comparison is available.'
        : highestSlot
          ? `Over the past ${window.days} days, ${highestSlot.label} had your highest average at ${highestSlot.average} mg/dL across ${highestSlot.count} reading${highestSlot.count === 1 ? '' : 's'} (range ${highestSlot.min}–${highestSlot.max} mg/dL).`
          : 'Log at least one reading in a time slot to see comparisons.',
    },
    {
      id: 'q-fasting-vs-post',
      question: 'How does fasting compare to post-meal?',
      answer:
        !hasData || !morningSlot || morningSlot.count === 0 || postMealSlots.length === 0
          ? 'To compare fasting and post-meal averages, log both Morning (fasting) and at least one after-meal slot during this period.'
          : (() => {
              const postVals = snapshot.currentReadings
                .filter((r) => r.timeSlot !== 'MORNING')
                .map((r) => r.value)
              const postAvg = roundOne(
                postVals.reduce((acc, v) => acc + v, 0) / postVals.length,
              )
              const diff = roundOne(postAvg - morningSlot.average)
              return `Your Morning (fasting) average is ${morningSlot.average} mg/dL (${morningSlot.count} readings), while your post-meal average is ${postAvg} mg/dL (${postVals.length} readings) — a difference of ${diff >= 0 ? `+${diff}` : diff} mg/dL.`
            })(),
    },
    {
      id: 'q-target-range',
      question: 'Am I meeting the 70–180 mg/dL target?',
      answer: !hasData
        ? 'Once readings are logged, Sweety tracks your percentage inside the ADA 70–180 mg/dL target range (goal ≥ 70%).'
        : `Your Time in Range is ${distribution.inRange.percent}% (${distribution.inRange.count} of ${stats.count} readings). Below 70 mg/dL: ${distribution.timeBelowRangePercent}%. Above 180 mg/dL: ${distribution.timeAboveRangePercent}%.${distribution.inRange.percent >= 70 ? ' This meets the general ≥ 70% reference target.' : ' Standard clinical guidance aims for 70% or higher.'}`,
    },
    {
      id: 'q-doctor-prep',
      question: 'What should I bring up with my doctor?',
      answer: !hasData
        ? 'Log several days of readings across different slots, then export a PDF report from the Reports tab to review with your clinician.'
        : `Key points from ${window.startDate} to ${window.endDate}: average ${stats.average} mg/dL${stats.gmiPercent !== null ? ` (GMI estimate ${stats.gmiPercent}%)` : ''}, Time in Range ${distribution.inRange.percent}%, variability (CV) ${stats.cvPercent}%${averageDelta !== null && previousStats.count >= 3 ? `, and average change of ${averageDelta >= 0 ? `+${averageDelta}` : averageDelta} mg/dL vs the prior ${window.days} days` : ''}.${snapshot.safetyAlerts.length > 0 ? ' Be sure to highlight the out-of-range low/high safety alerts flagged above.' : ''} You can export a formatted PDF from the Reports tab to share directly.`,
    },
  ]
}

function buildClinicianSummary(snapshot) {
  const { window, stats, distribution, slotPatterns, safetyAlerts } = snapshot
  const lines = [
    `Sweety Blood Glucose Summary (${window.startDate} to ${window.endDate}, ${window.days} days)`,
    `Readings Logged: ${stats.count} / ${window.expectedReadings} (${window.coveragePercent}% coverage)`,
    `Average: ${stats.average ?? '—'} mg/dL | Median: ${stats.median ?? '—'} mg/dL | Range: ${stats.min ?? '—'}–${stats.max ?? '—'} mg/dL`,
    `Time in Range (70–180 mg/dL): ${distribution.inRange.percent}% | Below 70: ${distribution.timeBelowRangePercent}% | Above 180: ${distribution.timeAboveRangePercent}%`,
    `Variability (CV): ${stats.cvPercent ?? '—'}%${stats.gmiPercent !== null ? ` | GMI Estimate: ${stats.gmiPercent}%` : ''}`,
    '',
    'Slot Averages:',
  ]

  for (const slot of slotPatterns) {
    lines.push(
      `- ${slot.label}: ${slot.average !== null ? `${slot.average} mg/dL (n=${slot.count}, ${slot.min}–${slot.max})` : 'No readings'}`,
    )
  }

  if (safetyAlerts.length > 0) {
    lines.push('', 'Flagged Threshold Alerts:')
    for (const alert of safetyAlerts) {
      lines.push(`- ${alert.title}: ${alert.count} reading(s)`)
    }
  }

  lines.push(
    '',
    'Note: Informational summary generated from self-logged readings. Not a medical diagnosis.',
  )
  return lines.join('\n')
}

module.exports = {
  generateInsights,
}
