import { DisplayValue, DisplayValueProps } from '../display-value'
import { FieldGroupProps, FieldItem } from '../field-item'
import { Group, GroupProps } from '../group'
import { ReactNode, useMemo } from 'react'

import { DeepKeyOf } from '@/types/util-types'
import { Empty } from 'antd'
import _ from 'lodash'
import { cn } from '@/lib/css'
import { maybeFun } from '@/utils'

export type DisplayRenderProps<T extends Record<string, any>> = Partial<{
  items: (DisplayItem<T>[] | DisplayItem<T>)[]
  data: T
  colGap: number
  layout: 'row' | 'column'
  fieldGroupProps: FieldGroupProps
}>

export type DisplayItem<T extends Record<string, any>> = {
  groupName?: string
  group?: boolean
  groupProps?: GroupProps
  groupItems?: (DisplayItem<T>[] | DisplayItem<T>)[]
  name?: DeepKeyOf<T>
  useFieldItem?: boolean
  label?: ReactNode
  props?: DisplayValueProps
  visible?: boolean | ((data: T) => boolean)
  render?: (value: any, data: T) => ReactNode
}

const InternalDisplayRender = ({
  items,
  data,
  colGap = 20,
  layout = 'column',
  fieldGroupProps,
}: DisplayRenderProps<any>) => {
  const renderComponent = (item: DisplayItem<any>) => {
    let value = getItemValue(item.name as string)

    const useFieldItem = _.isNil(item.useFieldItem) ? true : item.useFieldItem
    let dom = _.isNil(value) ? (
      '-'
    ) : item.render ? (
      item.render(value, data)
    ) : (
      <DisplayValue {...item.props} value={value} />
    )

    return (
      <div key={item.name as string} style={{ marginBottom: colGap }}>
        {useFieldItem ? <FieldItem label={item.label}>{dom}</FieldItem> : dom}
      </div>
    )
  }
  const buildItem = (
    item: DisplayItem<any> | DisplayItem<any>[],
    index: number,
    deep = 0
  ) => {
    if (_.isArray(item)) {
      return (
        <div
          className="flex justify-between"
          key={`col-${index}`}
          style={{ gap: colGap }}
        >
          {item.map((groupItem, idx) => {
            const key = `col-item-${groupItem.name}`
            return (
              <div key={key} className="flex-1">
                {buildItem(groupItem, idx, deep + 1)}
              </div>
            )
          })}
        </div>
      )
    }
    if (item.group) {
      if (deep === 0) {
        return (
          <Group {...item.groupProps} key={item.name as string}>
            {item.groupItems.map((groupItem, idx) => {
              // names.current.push(`group-item-${item.name}-${idx}`)
              return buildItem(groupItem, idx, deep + 1)
            })}
          </Group>
        )
      } else {
        console.warn('分组只能用在第一层')
        return null
      }
    }

    return renderComponent(item)
  }

  const getItemValue = (name: DeepKeyOf<any>) => {
    return _.get(data, name)
  }

  const filterItem = (item: DisplayItem<any>) => {
    if (_.has(item, 'visible')) {
      const visible = maybeFun(item.visible, data)
      return visible
    }
    return true
  }

  const finallyItems = useMemo(() => {
    return items.reduce<Array<DisplayItem<any> | DisplayItem<any>[]>>(
      (acc, item) => {
        if (Array.isArray(item)) {
          acc.push(item.filter(filterItem))
        } else {
          if (filterItem(item)) {
            acc.push(item)
          }
        }
        return acc
      },
      []
    )
  }, [items, filterItem])
  const renderItems = finallyItems.map((item, index) => {
    return buildItem(item, index)
  })
  if (_.isNil(data)) return <Empty className="pt-5" description="没有数据" />
  return (
    <FieldItem.Group
      between={false}
      component={false}
      colon={false}
      itemClassName={cn(
        'justify-start items-start',
        {
          ' flex-col ': layout === 'column',
          ' items-start': layout === 'row',
        },
        fieldGroupProps?.itemClassName
      )}
      {..._.omit(fieldGroupProps, 'itemClassName')}
    >
      {renderItems}
    </FieldItem.Group>
  )
}

export const DisplayRender = InternalDisplayRender as <
  T extends Record<string, any>
>(
  props: DisplayRenderProps<T>
) => ReactNode
