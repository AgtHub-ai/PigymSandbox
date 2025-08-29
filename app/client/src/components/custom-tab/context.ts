import { createContext, useContext } from 'react'

import { CustomTabContextData } from './types'

export const CustomTabContext = createContext<CustomTabContextData>(null)

export const useCustomTabContext = () => {
  const store = useContext(CustomTabContext)
  return store
}
