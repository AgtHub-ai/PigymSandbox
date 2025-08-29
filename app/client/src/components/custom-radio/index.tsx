import { Radio, RadioGroupProps } from 'antd'

import { useMemo } from 'react'

export type CustomRadioProps = Partial<
  {
    tipField: string
    options: { label: string; value: string; [key: string]: any }[]
  } & Omit<RadioGroupProps, 'options'>
>

export const CustomRadio = ({ value, options, ...props }: CustomRadioProps) => {
  const activeOption = useMemo(() => {
    if (!value) return null
    return options?.find((option) => option.value === value)
  }, [value, options])

  return (
    <div className="flex flex-col gap-2">
      <Radio.Group value={value} options={options} {...props}></Radio.Group>
      {activeOption && !!props.tipField && (
        <div className="text-secondary text-sm">{activeOption[props.tipField]}</div>
      )}
    </div>
  )
}
