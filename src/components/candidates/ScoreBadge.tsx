'use client'

import { useEffect, useState } from 'react'

const RADIUS = 40
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function scoreColor(score: number): string {
  if (score >= 75) return '#17C964'
  if (score >= 50) return '#F5A524'
  return '#F31260'
}

interface Props {
  score: number
}

export default function ScoreBadge({ score }: Props) {
  const [animated, setAnimated] = useState(false)
  const color = scoreColor(score)
  const progress = (score / 100) * CIRCUMFERENCE
  const offset = CIRCUMFERENCE - (animated ? progress : 0)

  useEffect(() => {
    const t = requestAnimationFrame(() => setAnimated(true))
    return () => cancelAnimationFrame(t)
  }, [])

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle
          cx="60" cy="60" r={RADIUS}
          fill="none" stroke="#e5e7eb" strokeWidth="8"
        />
        <circle
          cx="60" cy="60" r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 60 60)"
          style={{ transition: 'stroke-dashoffset 1s ease-out' }}
        />
        <text
          x="60" y="56"
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="26"
          fontWeight="bold"
          fill={color}
        >
          {score}
        </text>
        <text
          x="60" y="76"
          textAnchor="middle"
          fontSize="10"
          fill="#9ca3af"
        >
          из 100
        </text>
      </svg>
      <span className="text-xs font-medium text-gray-500">Совпадение</span>
    </div>
  )
}
