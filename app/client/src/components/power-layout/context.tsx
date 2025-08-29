import { LoaderData, SubmenuDisplayMode } from './interface'

import { MenuTree } from './utils'
import { createContext } from 'react'

export type ContextData = {
  language?: string
  menuTree: MenuTree
  submenuDisplayMode: SubmenuDisplayMode
}

export const PowerLayoutContext = createContext<ContextData | null>(null)
