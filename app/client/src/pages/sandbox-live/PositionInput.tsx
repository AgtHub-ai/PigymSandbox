import { Input, InputNumber } from 'antd'

import { FieldItem } from '@/components'

export type PositionInputProps = Partial<{
  value: number[]
  onChange: (value: number[]) => void
  maxX: number
  maxY: number
}>

export const PositionInput = ({
  value = [],
  maxX,
  maxY,
  onChange,
}: PositionInputProps) => {
  return (
    <FieldItem.Group
      between={false}
      component={false}
      componentProps={{
        className: 'flex gap-2',
      }}
      itemClassName="items-center gap-2 flex-1"
      labelClassName="h-auto"
      contentClassName="flex-1"
    >
      <FieldItem label="x">
        <InputNumber
          min={0}
          max={maxX}
          className="w-full"
          value={value?.[0]}
          onChange={(val) => onChange?.([val, value?.[1] || 0])}
        />
      </FieldItem>
      <FieldItem label="y">
        <InputNumber
          className="w-full"
          min={0}
          max={maxY}
          value={value?.[1]}
          onChange={(val) => onChange?.([value?.[0] || 0, val])}
        />
      </FieldItem>
    </FieldItem.Group>
  )
}
