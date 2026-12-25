import { describe, expect, it } from 'vitest'
import { createMemoryStorage } from '../lib/storage'
import { createApi } from './index'
import { createLocalAdapter } from './localAdapter'
import { createRestAdapter } from './restAdapter'

describe('createApi', () => {
  it('runs in local mode when VITE_API_URL is not set', () => {
    expect(createApi({ storage: createMemoryStorage(), env: {} }).mode).toBe('local')
    expect(createApi({ storage: createMemoryStorage(), env: { VITE_API_URL: '' } }).mode).toBe(
      'local',
    )
  })

  it('runs in REST mode when VITE_API_URL is set', () => {
    const api = createApi({
      storage: createMemoryStorage(),
      env: { VITE_API_URL: 'http://localhost:4000' },
    })
    expect(api.mode).toBe('rest')
  })

  it('uses local mode in this test run, like the live demo', () => {
    expect(createApi({ storage: createMemoryStorage() }).mode).toBe('local')
  })
})

describe('the two adapters', () => {
  it('offer exactly the same methods', () => {
    const storage = createMemoryStorage()
    const local = createLocalAdapter({ storage })
    const rest = createRestAdapter({ baseUrl: 'http://localhost:4000', storage })
    const methodsOf = (adapter) =>
      Object.keys(adapter)
        .filter((key) => typeof adapter[key] === 'function')
        .sort()

    expect(methodsOf(local)).toEqual(methodsOf(rest))
    expect(methodsOf(local)).toEqual([
      'cancelOrder',
      'getOrder',
      'getProduct',
      'listCategories',
      'listOrders',
      'listProducts',
      'login',
      'logout',
      'me',
      'placeOrder',
      'register',
    ])
  })
})
