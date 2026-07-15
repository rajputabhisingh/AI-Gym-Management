import axios from 'axios'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
})

client.interceptors.request.use((config) => {
  const raw = localStorage.getItem('gym_auth')
  if (raw) {
    try {
      const { access_token } = JSON.parse(raw)
      if (access_token) config.headers.Authorization = `Bearer ${access_token}`
    } catch {
      // corrupt storage — ignore, request goes out unauthenticated
    }
  }
  return config
})

export default client
