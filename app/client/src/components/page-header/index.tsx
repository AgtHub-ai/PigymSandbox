import { CustomSelect, CustomSelectProps } from '../CustomSelect'
import { ReactNode, memo, useCallback } from 'react'

import { FFIcon } from '../icon'
import _ from 'lodash'
import { cn } from '../../lib/css'
import styles from './style.module.scss'
import { useLocation } from 'react-router'
import { useRouter } from '../../hooks'

export type PageHeaderProps = Partial<
  {
    title: ReactNode
    extra: ReactNode
    middle: ReactNode
    onBack: ((...args: any) => void) | string
    space: boolean
  } & CustomSelectProps
>

export const PageHeader = memo<PageHeaderProps>(
  ({
    className,
    title,
    onChange,
    value,
    extra,
    middle,
    options = [],
    space = false,
    onBack,
  }) => {
    const router = useRouter()
    const route = useLocation()
    const handleBack = useCallback(() => {
      if (onBack) {
        if (_.isFunction(onBack)) {
          onBack(route)
        } else if (_.isString(onBack)) {
          router.push(onBack)
        }
      }
    }, [onBack, route, router])
    return (
      <div
        className={cn('leading-none relative', className, {
          'px-6 py-3': space,
        })}
      >
        <div className={cn('flex justify-between items-center')}>
          <div className={cn('flex gap-2 items-center text-lg text-heading')}>
            {onBack && (
              <span onClick={handleBack}>
                <FFIcon
                  type="arrow-left-outlined"
                  className="block cursor-pointer"
                />
              </span>
            )}
            {title}
          </div>
          {middle && (
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
              {middle}
            </div>
          )}
          <div className={cn('flex gap-4')}>{extra}</div>
        </div>
        {!_.isEmpty(options) && (
          <div className={styles.bottom}>
            <CustomSelect
              value={value}
              options={options}
              onChange={(...args) => {
                onChange(...args)
              }}
            />
          </div>
        )}
      </div>
    )
  }
)
