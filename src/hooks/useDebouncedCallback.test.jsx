import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDebouncedCallback } from './useDebouncedCallback'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useDebouncedCallback', () => {
  it('calls once, with the last arguments, after the calls have stopped', () => {
    const callback = vi.fn()
    const { result } = renderHook(() => useDebouncedCallback(callback, 300))
    const [run] = result.current

    run('l')
    vi.advanceTimersByTime(200)
    run('la')
    vi.advanceTimersByTime(200)
    run('lamp')
    expect(callback).not.toHaveBeenCalled()

    vi.advanceTimersByTime(299)
    expect(callback).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(callback).toHaveBeenCalledTimes(1)
    expect(callback).toHaveBeenCalledWith('lamp')
  })

  it('drops a pending call when cancelled', () => {
    const callback = vi.fn()
    const { result } = renderHook(() => useDebouncedCallback(callback, 300))
    const [run, cancel] = result.current

    run('lamp')
    cancel()
    vi.advanceTimersByTime(1000)

    expect(callback).not.toHaveBeenCalled()
  })

  it('drops a pending call when the component unmounts', () => {
    const callback = vi.fn()
    const { result, unmount } = renderHook(() => useDebouncedCallback(callback, 300))

    result.current[0]('lamp')
    unmount()
    vi.advanceTimersByTime(1000)

    expect(callback).not.toHaveBeenCalled()
  })

  it('runs the newest callback, and keeps the same functions between renders', () => {
    const first = vi.fn()
    const second = vi.fn()
    const { result, rerender } = renderHook(({ callback }) => useDebouncedCallback(callback, 300), {
      initialProps: { callback: first },
    })
    const [run, cancel] = result.current

    run('lamp')
    rerender({ callback: second })
    vi.advanceTimersByTime(300)

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledWith('lamp')
    expect(result.current[0]).toBe(run)
    expect(result.current[1]).toBe(cancel)
  })
})
