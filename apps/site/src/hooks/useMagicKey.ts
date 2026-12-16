import { useEffect, useEffectEvent } from 'react'

interface Props {
  goToNextQuestion: (e: KeyboardEvent) => void
  isLastQuestion: boolean
}

export function useMagicKey({ goToNextQuestion, isLastQuestion }: Props) {
  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    // Avoid calling onComplete multiple times when holding the shortcut on the last question.
    if (isLastQuestion && e.repeat) return
    if (e.altKey && (e.key === 'Escape' || e.key === 'Enter')) {
      goToNextQuestion(e)
    }
  })

  useEffect(() => {
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])
}
