import { CSSProperties, HTMLAttributes, ReactNode, memo } from 'react'

import { cn } from '@/lib/css'
import styles from './style.module.scss'

export type GroupProps = Partial<{
  headerExtra: ReactNode
  headerClassName: string
  headerExtraClassName: string
  headerStyle: CSSProperties
  titleClassName: string
  contentClassName: string
  title: ReactNode
  mark: boolean
  className: string
  children: ReactNode
}>

export const Group = memo<GroupProps>(
  ({
    className,
    title,
    headerExtra,
    headerClassName,
    headerExtraClassName,
    headerStyle,
    contentClassName,
    titleClassName,
    mark = true,
    children,
  }) => {
    return (
      <div className={cn(styles.wrap, className)}>
        <div className={cn(styles.header, headerClassName)} style={headerStyle}>
          <div
            className={cn(
              styles.title,
              {
                [styles.mark]: mark,
              },
              titleClassName
            )}
          >
            {title}
          </div>
          {headerExtra && (
            <div className={cn('flex gap-2', headerExtraClassName)}>
              {headerExtra}
            </div>
          )}
        </div>
        <div className={cn(styles.content, contentClassName)}>{children}</div>
      </div>
    )
  }
)
