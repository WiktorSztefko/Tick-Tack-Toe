const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

async function request(path, options) {
  const response = await fetch(`${API_URL}${path}`, options)
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }
  return response.json()
}

/** Last games from the database, newest first. */
export function getGames(limit = 10) {
  return request(`/api/games?limit=${limit}`)
}
