// Contract: docs/contracts/ui.md (API client) + docs/contracts/api.md
export class ApiError extends Error {
  /** @param {number} status HTTP status, 0 for a network failure
   *  @param {*} detail FastAPI `detail` (string, or an array for 422) */
  constructor(status, detail) {
    super(typeof detail === 'string' && detail ? detail : `Request failed (${status})`)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
  }
}

const STATIC_MODE = import.meta.env?.VITE_STATIC_API === '1'
const BASE_URL = import.meta.env?.BASE_URL ?? '/'

async function fetchJson(url, init = {}) {
  let res
  try {
    res = await fetch(url, {
      ...init,
      headers: { Accept: 'application/json', ...(init.headers ?? {}) },
    })
  } catch {
    throw new ApiError(0, 'Network error: is the server running?')
  }
  if (!res.ok) {
    let detail = res.statusText
    try {
      const body = await res.json()
      if (body && body.detail !== undefined) detail = body.detail
    } catch { /* non-JSON error body */ }
    throw new ApiError(res.status, detail)
  }
  try {
    return await res.json()
  } catch {
    throw new ApiError(res.status, 'The server sent an unreadable response.')
  }
}

const request = (path, init = {}) => fetchJson(`/api${path}`, init)
const requestStatic = (file) => fetchJson(`${BASE_URL}api-static/${file}`)

/** getProfile() -> Profile */
export const getProfile = () => (STATIC_MODE ? requestStatic('profile.json') : request('/profile'))
/** getExperience() -> {jobs: [Job], education: [Education]} */
export const getExperience = () => (STATIC_MODE ? requestStatic('experience.json') : request('/experience'))
/** getProjects() -> [Project] */
export const getProjects = () => (STATIC_MODE ? requestStatic('projects.json') : request('/projects'))
/** getProject(id) -> Project (404 throws ApiError) */
export const getProject = async (id) => {
  if (!STATIC_MODE) return request(`/projects/${encodeURIComponent(id)}`)
  const items = await requestStatic('projects.json')
  const found = items.find((p) => p.id === id)
  if (!found) throw new ApiError(404, 'Project not found')
  return found
}
/** getSkills() -> {stack: [{category, items}], learning: [{area, topics}]} */
export const getSkills = () => (STATIC_MODE ? requestStatic('skills.json') : request('/skills'))
/** getGithubRepos(limit = 12) -> [Repo] */
export const getGithubRepos = async (limit = 12) => {
  if (!STATIC_MODE) return request(`/github/repos?limit=${limit}`)
  const items = await requestStatic('github-repos.json')
  return items.slice(0, limit)
}
