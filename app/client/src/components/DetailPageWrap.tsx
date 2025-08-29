import { Button, ButtonProps } from 'antd'
import { ReactNode, memo, useState } from 'react'

import { PageHeader } from './page-header'
import { cn } from '@/lib/css'

export type DetailPageWrapProps = Partial<{
  hasFooter: boolean
  footerExtra: ReactNode
  title: ReactNode
  hasHeader: boolean
  headerClassName: string
  headerMiddle: ReactNode
  headerExtra: ReactNode
  contentClassName: string
  onBack: (() => void) | string
  onCancel: () => void
  onError: (error: any) => void
  confirm: () => Promise<any> | any
  buttonPosition: 'left' | 'right' | 'center'
  showConfirmButton: boolean
  showCancelButton: boolean
  confirmButtonProps: Omit<ButtonProps, 'loading' | 'onClick'>
  cancelButtonProps: Omit<ButtonProps, 'onClick'>
  className: string
  children: ReactNode
  confirmText: ReactNode
  footerClassName?: string
  cancelText: ReactNode
}>

export const DetailPageWrap = memo<DetailPageWrapProps>(
  ({
    title,
    hasHeader = true,
    footerClassName,
    headerExtra,
    footerExtra,
    className,
    children,
    onBack,
    headerMiddle,
    onCancel,
    onError,
    confirm,
    hasFooter = true,
    contentClassName,
    confirmText,
    cancelText,
    showCancelButton = true,
    showConfirmButton = true,
    buttonPosition = 'right',
    cancelButtonProps = {},
    confirmButtonProps = {},
    headerClassName,
  }) => {
    const [loading, setLoading] = useState(false)
    const handleConfirm = async () => {
      setLoading(true)
      try {
        await confirm()
      } catch (error) {
        onError?.(error)
      } finally {
        setLoading(false)
      }
    }
    return (
      <div
        className={cn(
          'relative flex flex-col w-full h-full bg-white rounded-2xl y-scroll',
          className
        )}
      >
        {hasHeader && (
          <PageHeader
            space
            title={title}
            extra={headerExtra}
            middle={headerMiddle}
            onBack={onBack}
            className={cn('sticky top-0 z-10 bg-white', headerClassName)}
          />
        )}
        <div
          className={cn(
            'flex flex-col flex-1 gap-6 p-6 shrink-0 y-scroll',
            contentClassName
          )}
        >
          {children}
        </div>
        {hasFooter && (
          <div
            className={cn(
              'flex items-center justify-between w-full p-5 bg-white border-t border-light ',
              footerClassName
            )}
          >
            <div className="flex gap-2">{footerExtra}</div>
            <div
              className={cn('flex items-center gap-2', {
                'justify-end': buttonPosition === 'right',
                'justify-center': buttonPosition === 'center',
                'justify-start': buttonPosition === 'left',
              })}
            >
              {showCancelButton && (
                <Button onClick={onCancel} {...cancelButtonProps}>
                  {cancelText || '取消'}
                </Button>
              )}
              {showConfirmButton && (
                <Button
                  onClick={handleConfirm}
                  type="primary"
                  loading={loading}
                  {...confirmButtonProps}
                >
                  {confirmText || '确认'}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }
)
