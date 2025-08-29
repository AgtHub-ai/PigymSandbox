import { memo, useMemo } from 'react'

import { Dict } from '@/utils'
import { Tag } from 'antd'

export type DictTagProps = Partial<{
  dict: Dict
  className: string
  value: string | any
  language?: string
  bordered?: boolean
}>

export const DictTag = memo<DictTagProps>(
  ({ className, dict, bordered = false, value, language }) => {
    const option = useMemo(() => {
      return dict?.getOption?.(value)
    }, [value, dict])

    if (option) {
      return (
        <Tag rootClassName={className} color={option.color} bordered={bordered}>
          {dict?.getLabel(value, language)}
        </Tag>
      )
    }
    return null
  }
)
