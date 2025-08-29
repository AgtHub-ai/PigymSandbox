import { Empty } from 'antd'
import { FFIcon } from '../icon'
import _ from 'lodash'
import { cn } from '@/lib/css'
import { useDataListStore } from './store'

export type DataListContentAreaProps = Partial<{}>

export const DataListContentArea = ({}: DataListContentAreaProps) => {
  const { props, state } = useDataListStore()
  const {
    contentClassName,
    renderItems,
    contentStyle,
    itemClassName,
    rowKey,
    itemStyle,
  } = props
  const { dataSource, loading } = state
  const isEmpty = _.isEmpty(dataSource)
  return (
    <>
      <div
        className={cn({
          [contentClassName]: !isEmpty,
          'py-10': isEmpty,
        })}
        style={{
          ...(contentStyle || {}),
        }}
      >
        {isEmpty && loading === false ? (
          <Empty />
        ) : (
          dataSource?.map((item, index) => {
            const key = item[rowKey]
            return (
              <div key={key} className={itemClassName} style={itemStyle}>
                {renderItems?.({ rowData: item, index })}
              </div>
            )
          })
        )}
      </div>
      <div
        className={cn('py-2 flex justify-center gap-2 text-primary text-sm', {
          hidden: !loading,
        })}
      >
        <FFIcon type="reload-outlined" className="animate-spin" />
        <span>正在加载数据...</span>
      </div>
    </>
  )
}
