import { describe, expect, it } from 'vitest'
import { canCancel, formatOrderNumber, orderTimeline } from './orders'

const at = (minute) => `2026-12-24T10:${String(minute).padStart(2, '0')}:00.000Z`

function order(status, history) {
  return { status, statusHistory: history.map((step, index) => ({ status: step, at: at(index) })) }
}

describe('formatOrderNumber', () => {
  it('pads the sequence to six digits after "LL-"', () => {
    expect(formatOrderNumber(1)).toBe('LL-000001')
    expect(formatOrderNumber(123)).toBe('LL-000123')
    expect(formatOrderNumber(1234567)).toBe('LL-1234567')
  })
})

describe('canCancel', () => {
  it('follows the status rules: only placed and packed orders can be cancelled', () => {
    expect(canCancel({ status: 'placed' })).toBe(true)
    expect(canCancel({ status: 'packed' })).toBe(true)
    expect(canCancel({ status: 'shipped' })).toBe(false)
    expect(canCancel({ status: 'delivered' })).toBe(false)
    expect(canCancel({ status: 'cancelled' })).toBe(false)
  })
})

describe('orderTimeline', () => {
  it('marks the current step and the ones still to come', () => {
    expect(orderTimeline(order('placed', ['placed']))).toEqual([
      { status: 'placed', at: at(0), state: 'current' },
      { status: 'packed', at: null, state: 'upcoming' },
      { status: 'shipped', at: null, state: 'upcoming' },
      { status: 'delivered', at: null, state: 'upcoming' },
    ])
  })

  it('marks earlier steps as done, with the time each was reached', () => {
    const steps = orderTimeline(order('shipped', ['placed', 'packed', 'shipped']))
    expect(steps.map((step) => step.state)).toEqual(['done', 'done', 'current', 'upcoming'])
    expect(steps[1]).toEqual({ status: 'packed', at: at(1), state: 'done' })
  })

  it('ends a cancelled order at the step where it was cancelled', () => {
    expect(orderTimeline(order('cancelled', ['placed', 'packed', 'cancelled']))).toEqual([
      { status: 'placed', at: at(0), state: 'done' },
      { status: 'packed', at: at(1), state: 'done' },
      { status: 'cancelled', at: at(2), state: 'cancelled' },
    ])
  })
})
