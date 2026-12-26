import { useEffect, useState } from 'react'

/**
 * Runs `load` whenever `key` changes. Keeps the previous data while the next request
 * is in flight and ignores answers that arrive out of order.
 */
export function useAsync(load, key) {
  const [state, setState] = useState({ status: 'loading', data: null, key: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    load().then(
      (data) => current && setState({ status: 'ready', data, key }),
      () => current && setState({ status: 'error', data: null, key }),
    )
    return () => {
      current = false
    }
    // `key` stands for everything `load` depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt])

  const retry = () => {
    setState({ status: 'loading', data: null, key: null })
    setAttempt((n) => n + 1)
  }
  return { ...state, stale: state.key !== key, retry }
}
