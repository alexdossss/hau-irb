import { useCallback, useEffect, useRef, useState } from 'react'
import type { ToastMessage } from './Toast'

export function useToast(duration = 6000) {
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const hide = useCallback(() => {
    window.clearTimeout(timer.current)
    setToast(null)
  }, [])

  const show = useCallback(
    (next: ToastMessage) => {
      window.clearTimeout(timer.current)
      setToast(next)
      timer.current = window.setTimeout(() => setToast(null), duration)
    },
    [duration],
  )

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return { toast, show, hide }
}
