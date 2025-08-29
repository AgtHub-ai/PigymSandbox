import { CSSProperties, ReactNode } from 'react'
import { Checkbox, CheckboxProps } from 'antd'

export type CustomCheckboxProps = {
  className?: string
  style?: CSSProperties

  value?: boolean
  text?: string
  onChange?: (value: boolean) => void
} & Omit<
  CheckboxProps,
  'onChange' | 'className' | 'style' | 'checked' | 'value' | 'children'
>

export const CustomCheckbox = ({
  className,
  style,
  text,
  value,
  onChange,
  ...props
}: CustomCheckboxProps) => {
  return (
    <Checkbox
      className={className}
      style={style}
      checked={value}
      onChange={(e) => onChange?.(e.target.checked)}
      {...props}
    >
      {text}
    </Checkbox>
  )
}
