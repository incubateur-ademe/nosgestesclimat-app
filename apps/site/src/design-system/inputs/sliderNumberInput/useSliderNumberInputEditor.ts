'use client'

import {
  type ChangeEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import * as v from 'valibot'

interface Options {
  value: number | null
  min: number
  inputMax: number
  errorMessage: string
  onValueCommit: (value: number) => void
}

export function useSliderNumberInputEditor({
  value,
  min,
  inputMax,
  errorMessage,
  onValueCommit,
}: Options) {
  const [draft, setDraft] = useState(() => String(value ?? 0))
  const [error, setError] = useState('')

  const inputRef = useRef<HTMLInputElement>(null)
  const isFocusedRef = useRef(false)

  // Outside focus, the committed value is the source of truth: an external
  // change (slider drag) replaces the draft and clears any error.
  useEffect(() => {
    if (isFocusedRef.current) return
    setDraft(String(value ?? 0))
    setError('')
  }, [value])

  const handleFocus = () => {
    isFocusedRef.current = true
  }

  const handleDraftChange = (event: ChangeEvent<HTMLInputElement>) => {
    setDraft(event.target.value)
    setError('')
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      if (parseDraftValue(draft, min, inputMax) === null) {
        setError(errorMessage)
        return
      }
      inputRef.current?.blur()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setDraft(String(value ?? 0))
      setError('')
    }
  }

  const commitOnBlur = () => {
    isFocusedRef.current = false

    const nextValue = parseDraftValue(draft, min, inputMax)

    if (nextValue === null) {
      setError(errorMessage)
      return
    }

    setError('')

    if (nextValue !== (value ?? 0)) {
      onValueCommit(nextValue)
    }
  }

  return {
    draft,
    error,
    inputRef,
    handleFocus,
    handleDraftChange,
    handleKeyDown,
    commitOnBlur,
  }
}

const draftValueSchema = (min: number, max: number) =>
  v.pipe(
    v.string(),
    v.regex(/^\d+$/),
    v.transform(Number),
    v.minValue(min),
    v.maxValue(max)
  )

/**
 * Returns the integer value only when the whole draft is a valid number
 * within the slider bounds. The draft itself is never modified.
 * The accepted format and the bounds live in `draftValueSchema`.
 */
function parseDraftValue(
  draft: string,
  min: number,
  max: number
): number | null {
  const parsed = v.safeParse(draftValueSchema(min, max), draft)

  return parsed.success ? parsed.output : null
}
