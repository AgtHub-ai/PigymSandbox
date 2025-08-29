import { FFIcon, FieldItem } from '@/components'
import { Select, Tooltip } from 'antd'

import { SandboxSpeed } from '@/lib/sandbox-render-engine/config'
import { cn } from '@/lib/css'
import { cva } from 'class-variance-authority'
import { formatFromSeconds } from '@/utils'
import { getRectInfo } from '@/hooks'
import { useRef } from 'react'
import { useSandboxReplayStore } from './store'

export type PlayControlProps = Partial<{}>

const iconVariances = cva(
  'border w-8 h-8 rounded-full flex items-center justify-center text-lg cursor-pointer',
  {
    variants: {
      isStop: {
        true: 'border-primary text-primary',
        false: 'border-error text-error',
      },
    },
  }
)
export const PlayControl = ({}: PlayControlProps) => {
  const {
    state,
    handleSpeedChange,
    handleProgressClick,
    handlePlay,
    handleStop,
    replay,
  } = useSandboxReplayStore()
  const progress = (
    parseFloat((state.now / state.duration).toString()) * 100
  ).toFixed(2)
  const isFinished = state.now >= state.duration

  const progressRef = useRef<HTMLDivElement>(null)
  const handleClick: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (state.isStop) return
    const info = getRectInfo(progressRef.current!)
    const width = e.clientX - info.x
    const now = parseInt(((width / info.width) * state.duration).toString())
    handleProgressClick(now)
  }
  return (
    <div className="flex gap-4 justify-center flex-col items-center h-full">
      <div className="flex flex-col gap-2 w-4/5 items-center">
        <div className="text-secondary text-xs">
          {formatFromSeconds(state.now)} / {formatFromSeconds(state.duration)}
        </div>
        <div
          ref={progressRef}
          onClick={handleClick}
          className={cn(
            ' w-full h-2 rounded-md bg-slate-200 relative cursor-pointer',
            {
              ' cursor-not-allowed': state.isStop,
            }
          )}
        >
          <div
            className={cn(
              'absolute top-0 left-0 h-full bg-primary rounded-md',
              {
                ' cursor-not-allowed bg-slate-400': state.isStop,
              }
            )}
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      </div>

      <div className="flex gap-2 items-center shrink-0 px-5">
        {isFinished ? (
          <>
            <Tooltip title="播放">
              <span
                className={cn(iconVariances({ isStop: true }))}
                onClick={replay}
              >
                <FFIcon type="ri-play-fill" />
              </span>
            </Tooltip>
          </>
        ) : (
          <>
            {state.isStop === true && (
              <Tooltip title="播放">
                <span
                  className={cn(iconVariances({ isStop: true }))}
                  onClick={handlePlay}
                >
                  <FFIcon type="ri-play-fill" />
                </span>
              </Tooltip>
            )}
            {state.isStop === false && (
              <Tooltip title="停止">
                <span
                  className={cn(iconVariances({ isStop: false }))}
                  onClick={handleStop}
                >
                  <FFIcon type="ri-stop-fill" />
                </span>
              </Tooltip>
            )}
          </>
        )}
        <FieldItem label="速率" labelClassName="mr-1" between={false}>
          <Select
            size="small"
            style={{ width: 80 }}
            disabled={state.isStop}
            value={state.speed}
            onChange={handleSpeedChange}
            options={SandboxSpeed.options}
          />
        </FieldItem>
      </div>
    </div>
  )
}
