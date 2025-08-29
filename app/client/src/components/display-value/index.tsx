import { CSSProperties, ReactNode, useMemo } from 'react'
import { Dict, isAvailableData, standardTime } from '@/utils'

import { Copyable } from '../Copyable'
import { DictTag } from '../dict-tag'
import { IconText } from '../icon-text'
import { Language } from '@/dicts/language.dict'
import { Timezones } from '@/dicts/timezones.dict'
import { Tooltip } from 'antd'
import _ from 'lodash'
import { cn } from '@/lib/css'
import dayjs from 'dayjs'

export type DisplayValueProps = Partial<{
  value: any
  emptyText: ReactNode
  type: 'text' | 'date' | 'dict' | 'link' | 'image'
  format: string
  dict: Dict
  tag: boolean
  ellipsis: boolean
  ellipsisLine: number
  tooltip: boolean
  copyable: boolean
  timezone: string
  language: string
  className: string
  linkText: string
  linkTarget: '_blank' | '_self'
  style: CSSProperties
}>

export const DisplayValue = ({
  className,
  style,
  ...props
}: DisplayValueProps) => {
  const {
    value,
    type = 'text',
    tooltip,
    dict,
    format,
    tag,
    linkText = '链接',
    linkTarget = '_self',
    language = Language.ZhCn,
    emptyText = '-',
    timezone = Timezones.AsiaShanghai,
    ellipsis = false,
    copyable = false,
    ellipsisLine = 1,
  } = props
  if (!isAvailableData(value)) {
    return <span className="text-secondary">{emptyText}</span>
  }

  let actualValue = value
  switch (type) {
    case 'date':
      actualValue = standardTime(value)
        .tz(timezone)
        .format(format || 'YYYY-MM-DD HH:mm:ss')
      break
    case 'dict':
      if (dict) {
        const useTag = tag === true
        if (useTag) {
          return (
            <DictTag
              className={' ellipsis-1'}
              dict={dict}
              language={language}
              value={value}
            />
          )
        }
        return dict.getLabel(value, language)
      }
    case 'link':
      return (
        <Copyable
          className="flex gap-1"
          copyable={copyable}
          copyContent={value}
        >
          <a
            className="text-primary"
            href={value}
            target={linkTarget}
            rel="noreferrer"
          >
            {linkText || value}
          </a>
        </Copyable>
      )
  }
  const res = (
    <Copyable
      copyable={copyable}
      copyContent={value}
      contentClassName={cn(className, {
        'ellipsis-1': ellipsis && ellipsisLine === 1,
        'ellipsis-2': ellipsis && ellipsisLine === 2,
      })}
    >
      {actualValue}
    </Copyable>
  )
  if (tooltip) {
    return <Tooltip title={actualValue}>{res}</Tooltip>
  }
  return res
}
