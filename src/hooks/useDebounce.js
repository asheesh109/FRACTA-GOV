import { useState, useEffect } from 'react'

/**
 * useDebounce — delays a value update until after a pause in changes
 * Used for search inputs to avoid filtering on every keystroke
 */
const useDebounce = (value, delay = 300) => {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debouncedValue
}

export default useDebounce
