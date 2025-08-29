import { ReactNode, memo } from 'react'

import { FFIcon } from './icon'
import { IconText } from './icon-text'
import { Tooltip } from 'antd'
import { cn } from '@/lib/css'
import { copy } from '@/utils'
import { useImmer } from 'use-immer'

export type CopyableProps = Partial<{
  copyable: boolean
  copyContent: string | number
  contentClassName: string
  text: string
  className: string
  children: ReactNode
}>

export const Copyable = memo<CopyableProps>(
  ({ children, contentClassName, copyable, className, copyContent }) => {
    const [success, setSuccess] = useImmer(false)
    const handleCopy = () => {
      setSuccess(false)
      copy(copyContent as string)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 1000)
    }
    return (
      <div className={cn('flex gap-2 items-center', className)}>
        <div className={contentClassName} title={copyContent as string}>
          {children}
        </div>
        {copyable && (
          <Tooltip
            color="white"
            open={success}
            title={
              <span className="inline-flex gap-1 text-default">
                <FFIcon type="check-outlined" className="text-success" />
                <span>复制成功</span>
              </span>
            }
          >
            <IconText
              type="primary"
              iconType="copy-outlined"
              onClick={handleCopy}
            ></IconText>
          </Tooltip>
        )}
      </div>
    )
  }
)
