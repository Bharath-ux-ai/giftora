import { useEffect, useState } from 'react'

/**
 * Runs `load` whenever `key` changes. Accepts synchronous `initialData` from in-memory cache
 * so route switches and filter clicks render immediately without a skeleton flash.
 */
export function useAsync(load, key, initialData) {
  const [state, setState] = useState(() =>
    initialData !== undefined ? { status: 'ready', data: initialData, key } : { status: 'loading', data: null, key: null },
  )
  const [attempt, setAttempt] = useState(0)

  const [prevKey, setPrevKey] = useState(key)
  if (key !== prevKey) {
    setPrevKey(key)
    if (initialData !== undefined) {
      setState({ status: 'ready', data: initialData, key })
    }
  }

  useEffect(() => {
    let current = true
    load().then(
      (data) => current && setState({ status: 'ready', data, key }),
      () => current && setState((prev) => (prev.status === 'ready' && prev.key === key ? prev : { status: 'error', data: null, key })),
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
