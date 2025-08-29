import { ComponentType } from 'react'
import { Navigate } from 'react-router'
import { getToken } from '@/lib/auth'

export function AuthGuard<P>(Component: ComponentType<P>) {
  return (props: P) => {
    const token = getToken()
    if (!!!token) {
      // return <Navigate to="/passport/login" />
      console.warn('未登录')
      return null
    }
    return <Component {...props} />
  }
}
