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
  max: number
  errorMessage: string
  onValueChange: (value: number | null) => void
  onValueCommit: (value: number) => void
}

export function useSliderNumberInputEditor({
  value,
  min,
  max,
  errorMessage,
  onValueChange,
  onValueCommit,
}: Options) {
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')

  const inputRef = useRef<HTMLInputElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const shouldReturnFocusRef = useRef(false)
  const valueAtEditStartRef = useRef<number | null>(value)
  // State updates are not synchronous: the ref blocks the blur that follows
  // Enter during unmount from committing the same draft twice.
  const isEditingRef = useRef(false)

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus()
      inputRef.current?.select()
      return
    }

    if (shouldReturnFocusRef.current) {
      shouldReturnFocusRef.current = false
      buttonRef.current?.focus()
    }
  }, [isEditing])

  const openEditor = () => {
    valueAtEditStartRef.current = value
    setDraft(String(value ?? 0))
    setError('')
    isEditingRef.current = true
    setIsEditing(true)
  }

  const closeEditor = (returnFocus: boolean) => {
    if (!isEditingRef.current) return
    isEditingRef.current = false
    shouldReturnFocusRef.current = returnFocus
    setIsEditing(false)
  }

  const commit = (returnFocus: boolean) => {
    if (!isEditingRef.current) return

    const nextValue = parseDraftValue(draft, min, max)

    if (nextValue === null) {
      setError(errorMessage)
      return
    }

    onValueCommit(nextValue)
    closeEditor(returnFocus)
  }

  const cancel = () => {
    if (!isEditingRef.current) return
    onValueChange(valueAtEditStartRef.current)
    setError('')
    closeEditor(true)
  }

  const handleDraftChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextDraft = event.target.value
    setDraft(nextDraft)
    setError('')

    const nextValue = parseDraftValue(nextDraft, min, max)

    if (nextValue !== null) {
      onValueChange(nextValue)
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      commit(true)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      cancel()
    }
  }

  const commitOnBlur = () => commit(false)

  return {
    isEditing,
    draft,
    error,
    inputRef,
    buttonRef,
    openEditor,
    handleDraftChange,
    handleKeyDown,
    commitOnBlur,
  }
}
