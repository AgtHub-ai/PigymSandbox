import { ActItemModel } from '@/types/domains/sandbox.domain'
import { ActItemRuleType } from '@/dicts/act-item-rule-type.dict'
import { DisplayRender } from '@/components/display-render'
import { DisplayValue } from '@/components/display-value'
import { FieldItem } from '@/components/field-item'
import { IconText } from '@/components/icon-text'
import _ from 'lodash'
import { useImmer } from 'use-immer'
import { useMemo } from 'react'
import { useSandboxInfoPanelStore } from '../store'

export type ActItemListProps = Partial<{}>

export type ActItemProps = Partial<{
  data: ActItemModel
}>

export const ActItem = ({ data }: ActItemProps) => {
  const {
    onActItemDelete,
    canDelete,
    actItemColorMap,
    canEdit,
    onActItemEdit,
  } = useSandboxInfoPanelStore()
  const [show, setShow] = useImmer(false)
  const regionText = (data.region || [])
    .map((region) => `(${region.toString()})`)
    .join(', ')
  const attrs = useMemo(() => {
    return Object.entries(data.state || {}).map(([key, value]) => {
      return {
        key,
        value,
      }
    })
  }, [data.state])
  const renderJson = (item: Record<string, any>) => {
    return (
      <pre className="text-xs whitespace-pre-wrap ">
        {JSON.stringify(item, null, 2)}
      </pre>
    )
  }
  const color = actItemColorMap?.[data.id]
  return (
    <div className="text-xs border border-light  bg-white rounded-md ">
      <div className="flex flex-col px-5 py-2  w-full">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5" style={{ backgroundColor: color }}></div>
          {data.item_name}
          <DisplayValue
            value={data.irtype}
            type="dict"
            dict={ActItemRuleType}
            tag
          />
        </div>
        <FieldItem.Group
          component={false}
          between={false}
          componentProps={{
            className:
              'text-secondary my-2 w-fit bg-slate-100 p-2 text-xs rounded-md',
          }}
          itemClassName="text-xs"
        >
          {_.isEmpty(attrs)
            ? '无属性'
            : attrs.map((item) => {
                return <FieldItem label={item.key}>{item.value}</FieldItem>
              })}
        </FieldItem.Group>
        <div className="text-secondary">{data.description}</div>
      </div>
      <div className="flex gap-2 px-5 py-2">
        {canDelete && (
          <IconText
            type="danger"
            iconType="delete-outlined"
            onClick={() => onActItemDelete(data)}
          >
            删除
          </IconText>
        )}
        {canEdit && (
          <IconText
            onClick={() => onActItemEdit(data)}
            type="primary"
            iconType="edit-outlined"
          >
            编辑
          </IconText>
        )}
      </div>

      <div
        className="text-center text-primary border-t py-1 cursor-pointer border-light"
        onClick={() => setShow(!show)}
      >
        {show ? '收起' : '展开'}
      </div>
      <DisplayRender
        data={data}
        colGap={5}
        fieldGroupProps={{
          component: false,
          componentProps: {
            className: ' bg-slate-100 p-3  rounded-md ',
            style: {
              display: show ? 'block' : 'none',
            },
          },
          contentClassName: 'text-xs',
          labelClassName: ' text-xs',
        }}
        items={[
          // {
          //   label: '初始状态',
          //   name: 'init_state',
          //   render(value, data) {
          //     return renderJson(value)
          //   },
          // },
          {
            label: '仅修改交互对象的属性',
            name: 'permitted',
            render(value, data) {
              return renderJson(value)
            },
          },
          {
            label: '位置',
            name: 'region',
            render: () => regionText,
          },
          {
            label: '物品处理逻辑描述',
            name: 'rules',
            render(value, data) {
              return <pre className="text-xs whitespace-pre-wrap">{value}</pre>
            },
          },
        ]}
      />
    </div>
  )
}

export const ActItemList = ({}: ActItemListProps) => {
  const { actItems } = useSandboxInfoPanelStore()
  return (
    <div className="p-3 flex flex-col gap-2 h-full y-scroll">
      {actItems.map((item) => {
        return <ActItem data={item} key={item.id} />
      })}
    </div>
  )
}
