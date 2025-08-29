export const isDevServer = import.meta.env.DEV

export const serverUrl =
  import.meta.env.VITE_API_SERVER || 'http://localhost:12346'
export const socketUrl =
  import.meta.env.VITE_SOCKET_URL || 'ws://localhost:12346'

export const appEnv = import.meta.env.VITE_APP_ENV || 'qa'

export const domain = import.meta.env.VITE_DOMAIN || 'localhost:12345'

export const storageUrl =
  import.meta.env.VITE_STORAGE_URL || 'http://localhost:9000/rihel-ai'
