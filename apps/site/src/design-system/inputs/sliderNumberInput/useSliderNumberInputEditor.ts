'use client'

import {
  type ChangeEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import { parseDraftValue } from './sliderNumberInputModel'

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
