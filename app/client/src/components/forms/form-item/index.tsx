import { Form, Tooltip } from 'antd'
import React, { ReactNode, memo, useContext } from 'react'

import { FormItemProps as AntFormItemProps } from 'antd/es/form/FormItem'
import { FFIcon } from '../../icon'
import _ from 'lodash'
import { cn } from '@/lib/css'
import styles from './style.module.scss'

export type FormItemProps = Partial<
  {
    labelExtra: ReactNode
    tooltip: ReactNode
    labelClassName: string
    noSpace: boolean
  } & AntFormItemProps
>

export const FormItem = memo<FormItemProps>(
  ({
    className,
    label,
    children,
    labelExtra,
    tooltip,
    noSpace = false,
    labelClassName,
    ...props
  }) => {
    return (
      <Form.Item
        label={
          label || labelExtra ? (
            <div
              className={cn('flex justify-between w-full', {
                'justify-end': props.labelAlign === 'right',
              })}
            >
              <div className="flex items-center gap-1 ">
                {tooltip ? (
                  <Tooltip title={tooltip}>
                    <FFIcon type="question-circle-outlined" />
                  </Tooltip>
                ) : null}
                <span className={cn('text-sm text-default', labelClassName)}>
                  {label}
                </span>
              </div>
              {labelExtra && <div>{labelExtra}</div>}
            </div>
          ) : null
        }
        className={cn(styles.wrap, {
          [styles.noSpace]: noSpace,
        })}
        {..._.omit(props, ['label', 'className'])}
      >
        {children}
      </Form.Item>
    )
  }
)
