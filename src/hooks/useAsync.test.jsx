import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useAsync } from './useAsync'

/** A promise that the test settles by hand. */
function deferred() {
  let resolve
  let reject
  const promise = new Promise((onResolve, onReject) => {
    resolve = onResolve
    reject = onReject
  })
  return { promise, resolve, reject }
}

describe('useAsync', () => {
  it('reports loading, then the data, and does not load again while the loader stays the same', async () => {
    const load = vi.fn().mockResolvedValue({ items: [1, 2, 3] })
    const { result, rerender } = renderHook(() => useAsync(load))
    expect(result.current).toMatchObject({ loading: true, data: undefined, error: null })

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.data).toEqual({ items: [1, 2, 3] })

    rerender()
    expect(load).toHaveBeenCalledTimes(1)
    expect(result.current.loading).toBe(false)
  })

  it('ignores an answer that arrives after the loader was replaced', async () => {
    const slow = deferred()
    const fast = deferred()
    const loadSlow = () => slow.promise
    const loadFast = () => fast.promise
    const { result, rerender } = renderHook(({ load }) => useAsync(load), {
      initialProps: { load: loadSlow },
    })

    rerender({ load: loadFast })
    await act(async () => fast.resolve('newer'))
    expect(result.current).toMatchObject({ loading: false, data: 'newer' })

    await act(async () => slow.resolve('older'))
    expect(result.current.data).toBe('newer')
  })

  it('keeps the previous data available while the next request is loading', async () => {
    const second = deferred()
    const loadFirst = () => Promise.resolve('page 1')
    const loadSecond = () => second.promise
    const { result, rerender } = renderHook(({ load }) => useAsync(load), {
      initialProps: { load: loadFirst },
    })
    await waitFor(() => expect(result.current.data).toBe('page 1'))

    rerender({ load: loadSecond })
    expect(result.current).toMatchObject({ loading: true, data: undefined, previousData: 'page 1' })

    await act(async () => second.resolve('page 2'))
    expect(result.current).toMatchObject({ loading: false, data: 'page 2', previousData: 'page 2' })
  })

  it('reports an error and loads again on reload', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce('recovered')
    const { result } = renderHook(() => useAsync(load))

    await waitFor(() => expect(result.current.error).toEqual(new Error('offline')))
    expect(result.current).toMatchObject({ loading: false, data: undefined })

    act(() => result.current.reload())
    expect(result.current).toMatchObject({ loading: true, error: null })

    await waitFor(() => expect(result.current.data).toBe('recovered'))
    expect(load).toHaveBeenCalledTimes(2)
  })
})
