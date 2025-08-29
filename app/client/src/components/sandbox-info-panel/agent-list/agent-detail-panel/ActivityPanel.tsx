import { Checkbox, Empty } from 'antd'
import { useEffect, useMemo } from 'react'

import { FieldItem } from '@/components/field-item'
import _ from 'lodash'
import { formatTime } from '@/utils'
import { useAgentDetailPanelStore } from './store'
import { useImmer } from 'use-immer'
import { useScrollEnd } from '@/hooks/use-scroll-end'

export type ActivityPanelProps = Partial<{}>

export const ActivityPanel = ({}: ActivityPanelProps) => {
  const { activityMap, agent } = useAgentDetailPanelStore()
  const activity = useMemo(() => {
    return activityMap[agent.agent_id] || []
  }, [activityMap, agent.agent_id])
  const renderData = useMemo(() => {
    return (
      _.chain(activity)
        .cloneDeep()
        // .reverse()
        .value()
    )
  }, [activity])

  const renderField = (data: string) => {
    return <pre className="text-xs whitespace-pre-wrap">{data || '-'}</pre>
  }
  const { domRef, play } = useScrollEnd()
  const [autoPlay, setAutoPlay] = useImmer(false)
  useEffect(() => {
    if (autoPlay) {
      play()
    }
  }, [renderData, autoPlay])
  if (_.isEmpty(activity)) {
    return <Empty description="暂无活动" className="py-4"></Empty>
  }

  return (
    <div className="flex relative flex-col h-full y-scroll gap-2" ref={domRef}>
      <div className="sticky top-0 w-full z-10 bg-white border-b border-light py-2 text-xs">
        <FieldItem
          colon={false}
          between={false}
          labelClassName="text-xs"
          itemClassName="gap-2"
          label="自动滚动到最新"
        >
          <Checkbox
            checked={autoPlay}
            onChange={(e) => {
              setAutoPlay(e.target.checked)
            }}
          />
        </FieldItem>
      </div>
      {renderData.map((item) => {
        const inspect = item.inspect
        const time = formatTime(item.time)
        return (
          <div
            className="text-xs flex flex-col gap-2"
            key={item.time.valueOf().toString()}
          >
            <div className="italic ">{time}</div>
            <FieldItem.Group
              component={false}
              between={false}
              componentProps={{
                className:
                  'flex flex-col gap-2 rounded-md p-2 bg-slate-100 text-xs',
              }}
              labelClassName="w-[40px] shrink-0"
              contentClassName="flex-1 text-default"
              itemClassName="flex items-start  text-xs gap-2"
            >
              <FieldItem label="观察">
                {renderField(inspect.observation)}
              </FieldItem>
              <FieldItem label="记忆">{renderField(inspect.memory)}</FieldItem>
              <FieldItem label="思考">{renderField(inspect.thought)}</FieldItem>
              <FieldItem label="动作">{renderField(inspect.action)}</FieldItem>
              <FieldItem label="反馈">
                {renderField(inspect.feedback)}
              </FieldItem>
              <FieldItem label="变更">{renderField(inspect.chang)}</FieldItem>
            </FieldItem.Group>
          </div>
        )
      })}
    </div>
  )
}
