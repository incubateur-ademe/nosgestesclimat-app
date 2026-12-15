import type { Metric } from '@/types/simulation'

export const carboneMetric = 'carbone' as const

export const eauMetric = 'eau' as const

export const metrics: Metric[] = [carboneMetric, eauMetric]
