import { Input } from 'antd'
import { TextAreaProps } from 'antd/es/input'
import { parseJson } from '@/utils'
import { useEffect } from 'react'
import { useImmer } from 'use-immer'

export type JsonInputProps = Partial<{
  value: Record<string, any>
  onChange: (value: Record<string, any>) => void
}> &
  Omit<TextAreaProps, 'value' | 'onChange'>

export const JsonInput = ({ value, onChange, ...props }: JsonInputProps) => {
  const [text, setText] = useImmer('')

  const handleChange = (val: string) => {
    setText(val)
    try {
      const data = JSON.parse(val)
      onChange?.(data)
    } catch (error) {
      onChange?.(value)
    }
  }

  return (
    <Input.TextArea
      value={text}
      onChange={(e) => handleChange(e.target.value)}
      {...props}
    />
  )
}
