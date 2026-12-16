import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCommitScheduler } from '../commitScheduler.ts'

describe('createCommitScheduler', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('commits once the scheduled delay elapses', () => {
    vi.useFakeTimers()
    const scheduler = createCommitScheduler()
    const commit = vi.fn()

    scheduler.schedule(300, commit)
    vi.advanceTimersByTime(299)
    expect(commit).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(commit).toHaveBeenCalledOnce()
  })

  it('replaces a pending commit when scheduled again', () => {
    vi.useFakeTimers()
    const scheduler = createCommitScheduler()
    const first = vi.fn()
    const second = vi.fn()

    scheduler.schedule(300, first)
    scheduler.schedule(300, second)
    vi.advanceTimersByTime(300)

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()
  })

  it('flushes a pending commit immediately and cancels one that was dropped', () => {
    vi.useFakeTimers()
    const scheduler = createCommitScheduler()
    const flushed = vi.fn()
    const cancelled = vi.fn()

    scheduler.schedule(300, flushed)
    scheduler.flush()
    expect(flushed).toHaveBeenCalledOnce()

    scheduler.schedule(800, cancelled)
    scheduler.cancel()
    vi.advanceTimersByTime(800)
    expect(cancelled).not.toHaveBeenCalled()
  })
})
