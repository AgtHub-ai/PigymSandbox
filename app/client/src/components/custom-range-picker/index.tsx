import { useCallback, useMemo } from 'react'

import { DatePicker } from 'antd'
import { RangePickerProps } from 'antd/es/date-picker'
import dayjs from 'dayjs'
import { toTimeRange } from '@/utils'

export type CustomRangePickerProps = Partial<{
  value: number[]
  onChange: (value: number[]) => void
}> &
  Omit<RangePickerProps, 'value' | 'onChange'>

export const CustomRangePicker = ({
  value,
  onChange,
  ...props
}: CustomRangePickerProps) => {
  const displayValue = useMemo(() => {
    if (!value) return null
    return value.filter(Boolean).map((item) => dayjs(item))
  }, [value])
  const handleChange: RangePickerProps['onChange'] = useCallback(
    (val) => {
      if (val) {
        const data = toTimeRange(val[0], val[1]).map((item) => item.valueOf())

        onChange?.(data)
      } else {
        onChange?.([])
      }
    },
    [onChange]
  )
  return (
    <DatePicker.RangePicker
      // @ts-ignore
      value={displayValue}
      {...props}
      onChange={handleChange}
    />
  )
}
