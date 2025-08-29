import { Input as AntInput } from 'antd'
import { PasswordProps as AntPasswordProps } from 'antd/es/input/Password'
import { FFIcon } from '../../icon'
import { cn } from '@/lib/css'
import { memo } from 'react'
import styles from './style.module.scss'

export type PasswordProps = Partial<
  {
    large: boolean
  } & AntPasswordProps
>
export const Password = memo<PasswordProps>(
  ({ className, large = true, ...props }) => {
    return (
      <AntInput.Password
        className={cn(styles.password, className, {
          [styles.large]: large,
        })}
        iconRender={(visible) => {
          return (
            <span className="cursor-pointer text-md">
              <FFIcon type={!visible ? 'eye-close' : 'eye-open'} />
            </span>
          )
        }}
        {...props}
      />
    )
  }
)
