import { CSSProperties, ComponentType, ReactNode, useMemo } from 'react'

import { CustomTabPaneProps } from './types'
import { cn } from '@/lib/css'

export type CustomTabProps = Partial<{
  activeKey: string
  onChange: (key: string) => void
  items: CustomTabPaneProps[]
  render: (pane: CustomTabPaneProps) => ReactNode

  children: ReactNode
  className: string
  style: CSSProperties
  tabClassName: string
  headerClassName: string
  contentClassName: string
  contentStyle: CSSProperties
}>

const InternalCustomTab = ({
  activeKey,
  onChange,
  render,
  children,
  items,
  contentClassName,
  contentStyle,
  tabClassName,
  headerClassName,
  ...props
}: CustomTabProps) => {
  const activePane = useMemo(() => {
    return items.find((item) => item.value === activeKey)
  }, [items, activeKey])

  const renderChildren = () => {
    let dom: any,
      pane = activePane

    if (pane?.component) {
      dom = <pane.component />
    } else if (pane?.children) {
      dom = pane.children
    } else if (render) {
      dom = render(activePane || {})
    }
    return dom
  }
  return (
    <div {...props}>
      <div className={cn('flex gap-4 border-b border-light', headerClassName)}>
        {items.map((item) => {
          return (
            <div
              className={cn(
                'text-default cursor-pointer text-xs pb-2',
                {
                  'text-primary': item.value === activeKey,
                },
                tabClassName
              )}
              onClick={() => onChange?.(item.value)}
              key={item.value}
            >
              {item.label}
            </div>
          )
        })}
      </div>
      <div className={cn('mt-2', contentClassName)} style={contentStyle}>
        {renderChildren()}
      </div>
    </div>
  )
}

export const CustomTab = InternalCustomTab as typeof InternalCustomTab
