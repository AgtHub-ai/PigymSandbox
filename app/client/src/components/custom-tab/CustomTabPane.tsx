import { CustomTabPaneProps } from './types'
import { useCustomTabContext } from './context'
import { useEffect } from 'react'

export const CustomTabPane = (props: CustomTabPaneProps) => {
  const { addTab } = useCustomTabContext()
  useEffect(() => {
    addTab(props)
  }, [props, addTab])
  return null
}
