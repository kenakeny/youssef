import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, getGithubRepos, getProject, getProjects } from './client.js'

afterEach(() => vi.unstubAllGlobals())
const res = (body, status = 200) => ({ ok: status < 400, status, statusText: 'Err', json: async () => body })

describe('api client', () => {
  it('builds URLs, default limit and encodes ids', async () => {
    const f = vi.fn().mockResolvedValue(res([]))
    vi.stubGlobal('fetch', f)
    await getProjects()
    await getProject('a b/c')
    await getGithubRepos()
    await getGithubRepos(3)
    expect(f.mock.calls.map((c) => c[0])).toEqual([
      '/api/projects', '/api/projects/a%20b%2Fc', '/api/github/repos?limit=12', '/api/github/repos?limit=3',
    ])
  })

  it('throws ApiError with status and detail', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(res({ detail: 'GitHub is unavailable right now' }, 503)))
    const err = await getGithubRepos().catch((e) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(503)
    expect(err.detail).toBe('GitHub is unavailable right now')
    expect(err.message).toBe('GitHub is unavailable right now')
  })

  it('keeps array details (422) and uses a generic message', async () => {
    const detail = [{ loc: ['query', 'limit'], msg: 'bad' }]
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(res({ detail }, 422)))
    const err = await getGithubRepos().catch((e) => e)
    expect(err.detail).toEqual(detail)
    expect(err.message).toBe('Request failed (422)')
  })

  it('maps network failures to status 0', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('x')))
    const err = await getProjects().catch((e) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(0)
  })
})
