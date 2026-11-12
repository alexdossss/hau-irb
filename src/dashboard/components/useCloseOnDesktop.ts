import { useEffect } from 'react'

function useCloseOnDesktop(onDesktop: () => void) {
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1280px)')
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) onDesktop()
    }
    query.addEventListener('change', handleChange)
    return () => query.removeEventListener('change', handleChange)
  }, [onDesktop])
}

export default useCloseOnDesktop
