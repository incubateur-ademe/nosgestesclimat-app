import type { DottedName } from '@incubateur-ademe/nosgestesclimat'

interface PendingCommit {
  timeout: ReturnType<typeof setTimeout>
  commit: () => void
}

export interface CommitScheduler {
  schedule: (name: DottedName, delayMs: number, commit: () => void) => void
  flush: (name: DottedName) => void
  cancel: (name: DottedName) => void
}

/** Debounce a commit per question until its delay elapses or it is flushed. */
export function createCommitScheduler(): CommitScheduler {
  const pending = new Map<DottedName, PendingCommit>()

  const cancel = (name: DottedName) => {
    const entry = pending.get(name)
    if (!entry) return
    clearTimeout(entry.timeout)
    pending.delete(name)
  }

  const flush = (name: DottedName) => {
    const entry = pending.get(name)
    if (!entry) return
    cancel(name)
    entry.commit()
  }

  return {
    schedule: (name, delayMs, commit) => {
      cancel(name)
      pending.set(name, {
        timeout: setTimeout(() => flush(name), delayMs),
        commit,
      })
    },
    flush,
    cancel,
  }
}
