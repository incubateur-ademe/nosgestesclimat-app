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
  const [textInputValueDraft, setTextInputValueDraft] = useState(() =>
    String(value ?? 0)
  )
  const [error, setError] = useState('')

  const inputRef = useRef<HTMLInputElement>(null)
  const isFocusedRef = useRef(false)

  // Outside focus, the committed value is the source of truth: an external
  // change (slider drag) replaces the text input value draft and clears any error.
  useEffect(() => {
    if (isFocusedRef.current) return
    setTextInputValueDraft(String(value ?? 0))
    setError('')
  }, [value])

  const handleFocus = () => {
    isFocusedRef.current = true
  }

  const handleTextInputValueDraftChange = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    setTextInputValueDraft(event.target.value)
    setError('')
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      if (
        parseTextInputValueDraft(textInputValueDraft, min, inputMax) === null
      ) {
        setError(errorMessage)
        return
      }
      inputRef.current?.blur()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setTextInputValueDraft(String(value ?? 0))
      setError('')
    }
  }

  const commitOnBlur = () => {
    isFocusedRef.current = false

    const nextValue = parseTextInputValueDraft(
      textInputValueDraft,
      min,
      inputMax
    )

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
    textInputValueDraft,
    error,
    inputRef,
    handleFocus,
    handleTextInputValueDraftChange,
    handleKeyDown,
    commitOnBlur,
  }
}

const textInputValueDraftSchema = (min: number, max: number) =>
  v.pipe(
    v.string(),
    v.regex(/^\d+$/),
    v.transform(Number),
    v.minValue(min),
    v.maxValue(max)
  )

/**
 * Returns the integer value only when the whole text input value draft is a valid
 * number within the slider bounds. The text input value draft itself is never
 * modified. The accepted format and the bounds live in `textInputValueDraftSchema`.
 */
function parseTextInputValueDraft(
  textInputValueDraft: string,
  min: number,
  max: number
): number | null {
  const parsed = v.safeParse(
    textInputValueDraftSchema(min, max),
    textInputValueDraft
  )

  return parsed.success ? parsed.output : null
}
