import { DataListApi, DataListProps } from './types'
import { DataListProvider, useDataListStore } from './store'
import {
  ReactNode,
  Ref,
  forwardRef,
  memo,
  useImperativeHandle,
  useMemo,
} from 'react'

import { DataListContentArea } from './ContentArea'
import { DataListSearchArea } from './SearchArea'
import { DataListToolbarArea } from './ToolbarArea'
import { cn } from '@/lib/css'

const InternalDataList = forwardRef<DataListApi>(({}, ref) => {
  const { handleReset, props, mainRef, search, state } = useDataListStore()
  useImperativeHandle(
    ref,
    () => {
      return {
        search: search,
        getDataSource: () => state.dataSource,
        reset: handleReset,
      }
    },
    [search]
  )
  return (
    <div
      ref={mainRef}
      style={{
        ...(props.style || {}),
        // overflow: state.loading ? 'hidden' : 'hidden auto'
        overflow: 'hidden auto',
      }}
      className={cn(
        'data-list w-full flex flex-col gap-5 h-full relative',
        props.className
      )}
    >
      <DataListSearchArea />
      <DataListToolbarArea />
      <DataListContentArea />
    </div>
  )
})

export const DataListInner = (props: DataListProps, ref: Ref<DataListApi>) => {
  const actualProps = useMemo(() => {
    return {
      hasSearch: true,
      rowKey: 'id',
      pageSize: 10,
      searchItems: [],
      offsetBottom: 200,
      ...props,
    }
  }, [props])

  return (
    <DataListProvider {...actualProps}>
      <InternalDataList ref={ref} />
    </DataListProvider>
  )
}

export const DataList = memo(forwardRef(DataListInner)) as <
  T extends Record<string, any> = Record<string, any>
>(
  props: DataListProps<T> & { ref?: Ref<DataListApi<T>> }
) => ReactNode
export * from './types'
