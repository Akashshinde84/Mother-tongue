import test from 'node:test'
import assert from 'node:assert/strict'
import { hasSession, expireSession } from '../src/api/session.js'
import { errorMessage } from '../src/api/errors.js'
import api from '../src/api/client.js'

const values = new Map()
globalThis.localStorage = {
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
  removeItem: (key) => values.delete(key),
}
let redirected = ''
globalThis.window = { location: { pathname: '/dashboard', replace: (path) => { redirected = path } } }
const token = (claims) => `header.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`

test('missing, invalid, and expired local sessions are rejected', () => {
  values.clear()
  assert.equal(hasSession(), false)
  for (const invalid of ['malformed', token({ exp: 1 }), token({})]) {
    values.set('token', invalid)
    assert.equal(hasSession(), false)
    assert.equal(values.has('token'), false)
  }
  values.set('token', token({ exp: Date.now() / 1000 + 600 }))
  assert.equal(hasSession(), true)
})

test('session expiry clears token and redirects with notice', () => {
  expireSession()
  assert.equal(values.has('token'), false)
  assert.equal(redirected, '/login?expired=1')
})

test('authentication validation errors always become strings', () => {
  assert.equal(errorMessage({ response: { data: { errors: [{ field: 'body.email', message: 'Invalid email' }] } } }), 'body.email: Invalid email')
  assert.equal(errorMessage({ response: { data: { detail: [{ msg: 'Invalid' }] } } }), 'Invalid')
  assert.equal(typeof errorMessage({ response: { data: { detail: { bad: true } } } }), 'string')
})

test('401 interceptor expires only the currently sent session', async () => {
  const current = token({ exp: Date.now() / 1000 + 600 })
  values.set('token', current)
  redirected = ''
  const adapter = async (config) => {
    throw { config, response: { status: 401 } }
  }
  await assert.rejects(api.get('/api/auth/me', { adapter }))
  assert.equal(values.has('token'), false)
  assert.equal(redirected, '/login?expired=1')
  values.set('token', current)
  redirected = ''
  await assert.rejects(api.post('/api/auth/login', {}, { adapter }))
  assert.equal(values.get('token'), current)
  assert.equal(redirected, '')
})
