import { useState, useEffect, useCallback } from 'react'

/**
 * useLocalPrefs — stores non-sensitive UI preferences in sessionStorage
 * (not auth tokens — just layout/display preferences)
 */
const useLocalPrefs = (key, defaultValue) => {
  const storageKey = `fracta_pref_${key}`

  const [value, setValue] = useState(() => {
    try {
      const stored = sessionStorage.getItem(storageKey)
      return stored !== null ? JSON.parse(stored) : defaultValue
    } catch {
      return defaultValue
    }
  })

  const setStoredValue = useCallback((newValue) => {
    try {
      const valueToStore = newValue instanceof Function ? newValue(value) : newValue
      setValue(valueToStore)
      sessionStorage.setItem(storageKey, JSON.stringify(valueToStore))
    } catch (error) {
      console.warn('[Fracta] Could not save preference:', key, error)
    }
  }, [key, storageKey, value])

  const resetValue = useCallback(() => {
    sessionStorage.removeItem(storageKey)
    setValue(defaultValue)
  }, [storageKey, defaultValue])

  return [value, setStoredValue, resetValue]
}

export default useLocalPrefs
