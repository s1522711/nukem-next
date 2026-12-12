import { describe, expect, it } from 'vitest'
import { launchKeysValid, placeOrder } from './checkout'

const valid = {
  cartItems: [{ itemCode: 'Nick', quantity: 1 }],
  firstName: 'Joe',
  lastName: 'Doe',
  email: 'joe@example.com',
  country: 'US',
  address: '1 Main St',
  zip: '12345',
  ccNumber: '4111 1111 1111 1111',
}

// These all fail before the database is touched.
describe('placeOrder validation', () => {
  it('sends an empty or malformed cart back to the cart', async () => {
    expect(await placeOrder({ ...valid, cartItems: [] }, 1, false)).toEqual({ ok: false, stage: 'cart', error: 'Cart is empty' })
    expect(await placeOrder({ ...valid, cartItems: 'nope' }, 1, false)).toMatchObject({ stage: 'cart' })
    expect(await placeOrder({ ...valid, cartItems: [{ itemCode: 'Nick', quantity: -1 }] }, 1, false)).toMatchObject({
      stage: 'cart',
      error: 'Invalid item quantity',
    })
  })

  it('rejects bad payment details on the payment step', async () => {
    expect(await placeOrder({ ...valid, firstName: 'Jo' }, 1, false)).toMatchObject({ stage: 'payment', error: 'Invalid first name' })
    expect(await placeOrder({ ...valid, email: 'nope' }, 1, false)).toMatchObject({ error: 'Invalid email' })
    expect(await placeOrder({ ...valid, country: 'FR' }, 1, false)).toMatchObject({
      error: 'Shipping to this country is banned by company policy.',
    })
    expect(await placeOrder({ ...valid, ccNumber: '4111' }, 1, false)).toMatchObject({ error: 'Invalid credit card' })
    expect(await placeOrder({ ...valid, paymentMethod: 'crypto', cryptoWallet: 'abc' }, 1, false)).toMatchObject({
      error: 'Invalid crypto wallet',
    })
  })

  it('ignores fields of the wrong type instead of crashing', async () => {
    expect(await placeOrder({ ...valid, firstName: 42 }, 1, false)).toMatchObject({ error: 'Invalid first name' })
  })
})

describe('launchKeysValid', () => {
  const now = Date.now()
  it('accepts keys turned within a second of each other', () => {
    expect(launchKeysValid(now, now + 900)).toBe(true)
    expect(launchKeysValid(String(now), String(now - 500))).toBe(true)
  })
  it('rejects keys too far apart, missing, stale or in the future', () => {
    expect(launchKeysValid(now, now + 1500)).toBe(false)
    expect(launchKeysValid(now, null)).toBe(false)
    expect(launchKeysValid(now - 31 * 60_000, now - 31 * 60_000)).toBe(false)
    expect(launchKeysValid(now + 2 * 60_000, now + 2 * 60_000)).toBe(false)
  })
})
