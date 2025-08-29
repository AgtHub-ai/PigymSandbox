import { Input as AntInput, InputProps as AntInputProps, Button } from 'antd'
import { Countdown, countdown } from '@/utils'
import { memo, useRef } from 'react'

import { cn } from '@/lib/css'
import styles from './style.module.scss'
import { useResettable } from '../../../hooks/use-resettable'

export type VerifyCodeInput = Partial<
  {
    fetchCode: () => Promise<any>
    time: number
    large: boolean
  } & AntInputProps
>

export const VerifyCodeInput = memo<VerifyCodeInput>(
  ({
    className,
    time = 60 * 5,
    fetchCode = () => Promise.resolve(),
    large = true,
    ...props
  }) => {
    const { data, reset, setData } = useResettable({
      loading: false,
      restSeconds: 0,
    })

    const isDone = data.restSeconds <= 0
    const timer = useRef<Countdown>(
      countdown(time, {
        onStart() {
          setData((d) => {
            d.restSeconds = time
          })
        },
        onEnd() {
          reset()
        },
        onTick(rest) {
          setData((d) => {
            d.restSeconds = rest
          })
        },
      })
    )
    const handleClick = async () => {
      if (!isDone) return
      try {
        setData((d) => {
          d.loading = true
        })
        await fetchCode()
        setData((d) => {
          d.loading = false
          d.restSeconds = time
        })
        timer.current.start()
      } catch (error) {
        console.error(error)
        setData((d) => {
          d.loading = false
        })
        timer.current.reset()
      }
    }

    return (
      <AntInput
        className={cn(styles.wrap, className, {
          [styles.large]: large,
        })}
        {...props}
        suffix={
          <div className="border-l ">
            <Button
              type="link"
              loading={data.loading}
              disabled={data.restSeconds > 0 || props.disabled}
              className="pr-0"
              size="small"
              onClick={handleClick}
            >
              {isDone ? (
                <span>获取验证码</span>
              ) : (
                <span className="inline-flex w-10">
                  剩余{data.restSeconds}秒
                </span>
              )}
            </Button>
          </div>
        }
      />
    )
  }
)
