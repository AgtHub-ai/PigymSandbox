const tokenKey = 'token'
export function getToken() {
  return localStorage.getItem(tokenKey)
}
export function setToken(data: string) {
  localStorage.setItem(tokenKey, data)
}
export function removeToken() {
  localStorage.removeItem(tokenKey)
}
