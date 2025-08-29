import { ReactNode, forwardRef } from 'react'

import { FieldGroupContext } from './context'
import { FieldItemProps } from './interface'
import _ from 'lodash'
import { cn } from '@/lib/css'
import { useMergeProps } from '@/hooks'
import { useResolveDataMultiple } from '../../hooks/use-resolve-data'

export const FieldItem = forwardRef<HTMLDivElement, FieldItemProps>(
  ({ label, children, ...props }, ref) => {
    const { colon, between } = useResolveDataMultiple(
      FieldGroupContext,
      props,
      [
        ['colon', true],
        ['between', true],
        ['labelClassName'],
        ['contentClassName'],
        ['itemClassName'],
      ]
    )

    const { labelClassName, contentClassName, itemClassName } = useMergeProps(
      FieldGroupContext,
      props,
      {
        labelClassName: (cv, pv) => cn(cv, pv),
        contentClassName: (cv, pv) => cn(cv, pv),
        itemClassName: (cv, pv) => cn(cv, pv),
      }
    )

    return (
      <div
        className={cn(
          'flex items-center  text-sm ',
          {
            'justify-between': between,
          },
          itemClassName,
          props.className
        )}
      >
        <div
          className={cn('text-[#8791A8] h-full', labelClassName)}
          title={typeof label === 'string' ? label : ''}
        >
          {label}
          {colon ? ':' : null}
        </div>
        <div className={cn(contentClassName)}>{children}</div>
      </div>
    )
  }
)
