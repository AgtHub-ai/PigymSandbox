import { Input as AntInput, InputProps as AntInputProps } from 'antd'

import { cn } from '@/lib/css'
import { memo } from 'react'
import styles from './style.module.scss'

export type InputProps = Partial<
  {
    large: boolean
  } & AntInputProps
>

export const Input = memo<InputProps>(
  ({ className, large = true, ...props }) => {
    return (
      <AntInput
        className={cn(styles.wrap, className, {
          [styles.large]: large,
        })}
        {...props}
      />
    )
  }
)
