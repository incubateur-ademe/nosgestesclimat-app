import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCommitScheduler } from '../commitScheduler.ts'

const SURFACE = 'logement . surface' satisfies DottedName
const DEVICES = 'divers . numérique . appareils' satisfies DottedName

describe('createCommitScheduler', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('commits once the scheduled delay elapses', () => {
    vi.useFakeTimers()
    const scheduler = createCommitScheduler()
    const commit = vi.fn()

    scheduler.schedule(SURFACE, 300, commit)
    vi.advanceTimersByTime(299)
    expect(commit).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(commit).toHaveBeenCalledOnce()
  })

  it('replaces a pending commit for the same question', () => {
    vi.useFakeTimers()
    const scheduler = createCommitScheduler()
    const first = vi.fn()
    const second = vi.fn()

    scheduler.schedule(SURFACE, 300, first)
    scheduler.schedule(SURFACE, 300, second)
    vi.advanceTimersByTime(300)

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()
  })

  it('keeps questions independent', () => {
    vi.useFakeTimers()
    const scheduler = createCommitScheduler()
    const surface = vi.fn()
    const devices = vi.fn()

    scheduler.schedule(SURFACE, 300, surface)
    scheduler.schedule(DEVICES, 800, devices)
    vi.advanceTimersByTime(300)

    expect(surface).toHaveBeenCalledOnce()
    expect(devices).not.toHaveBeenCalled()

    vi.advanceTimersByTime(500)
    expect(devices).toHaveBeenCalledOnce()
  })

  it('flushes a pending commit immediately and cancels one that was dropped', () => {
    vi.useFakeTimers()
    const scheduler = createCommitScheduler()
    const flushed = vi.fn()
    const cancelled = vi.fn()

    scheduler.schedule(SURFACE, 300, flushed)
    scheduler.flush(SURFACE)
    expect(flushed).toHaveBeenCalledOnce()

    scheduler.schedule(DEVICES, 800, cancelled)
    scheduler.cancel(DEVICES)
    vi.advanceTimersByTime(800)
    expect(cancelled).not.toHaveBeenCalled()
  })
})
