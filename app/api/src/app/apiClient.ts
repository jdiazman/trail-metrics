import axios from 'axios'

const apiClient = axios.create({
  responseType: 'json',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30_000,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
})

export default apiClient