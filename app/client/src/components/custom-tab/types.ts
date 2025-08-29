import { ComponentType, ReactNode } from 'react'

export type CustomTabPaneProps = Partial<{
  label: ReactNode
  children: ReactNode
  value: string
  className: string
  style: string
  component?: ComponentType<any>
}>
