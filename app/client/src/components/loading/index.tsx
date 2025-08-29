import { Flex, Spin } from 'antd'

import { FFIcon } from '../icon'
import { cn } from '@/lib/css'
import { memo } from 'react'
import styles from './style.module.scss'

export type LoadingProps = {
  tips?: string
  className?: string
  tipClassName?: string
}
export const Loading = memo(
  ({ tips = '加载中...', className, tipClassName }: LoadingProps) => {
    return (
      <div className={cn(styles.wrap, className)}>
        <span className="text-lg text-primary">
          <FFIcon type="loading-outlined" />
        </span>
        <p className={cn(styles.text, tipClassName)}>{tips}</p>
      </div>
    )
  }
)
