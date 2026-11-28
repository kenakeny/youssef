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

async function request(path, init = {}) {
  let res
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      headers: { Accept: 'application/json', ...(init.headers ?? {}) },
    })
  } catch {
    throw new ApiError(0, 'Network error — is the server running?')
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

/** getProfile() -> Profile */
export const getProfile = () => request('/profile')
/** getExperience() -> {jobs: [Job], education: [Education]} */
export const getExperience = () => request('/experience')
/** getProjects() -> [Project] */
export const getProjects = () => request('/projects')
/** getProject(id) -> Project (404 throws ApiError) */
export const getProject = (id) => request(`/projects/${encodeURIComponent(id)}`)
/** getSkills() -> {stack: [{category, items}], learning: [{area, topics}]} */
export const getSkills = () => request('/skills')
/** getGithubRepos(limit = 12) -> [Repo] */
export const getGithubRepos = (limit = 12) => request(`/github/repos?limit=${limit}`)
