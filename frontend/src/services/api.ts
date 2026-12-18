import axios, { type AxiosError, type AxiosRequestConfig } from 'axios'

interface CustomRequestConfig extends AxiosRequestConfig {
  _retryCount?: number
}

/** The one Axios instance used for every call to the MediCare backend. */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  // Sends the HTTP-only login cookie with each request (Phase 2).
  withCredentials: true,
  timeout: 30_000,
})

// Auto-retry interceptor for transient 503/502 errors (e.g. server waking up / DB connecting)
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as CustomRequestConfig | undefined
    if (!config) return Promise.reject(error)

    config._retryCount = config._retryCount ?? 0

    // Retry only on network timeouts, network errors, or 502/503/504 (server wake up / DB reconnect)
    const isRetryable =
      !error.response ||
      error.response.status === 503 ||
      error.response.status === 502 ||
      error.response.status === 504 ||
      error.code === 'ECONNABORTED'

    // Up to 2 retries with backoff
    if (isRetryable && config._retryCount < 2) {
      config._retryCount += 1
      const delayMs = config._retryCount * 1500
      await new Promise((resolve) => setTimeout(resolve, delayMs))
      return api(config)
    }

    return Promise.reject(error)
  }
)
