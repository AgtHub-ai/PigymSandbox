import { Button, Dropdown, Image } from 'antd'
import { FFIcon, FieldItem, IconText } from '@/components'
import { MouseEventHandler, memo, useMemo } from 'react'

import { DisplayValue } from '@/components/display-value'
import { SandboxModel } from '@/types/domains/sandbox.domain'
import { SandboxRunStatus } from '@/dicts/sandbox-run-status.dict'
import { cn } from '@/lib/css'

export type SandboxItemCardProps = Partial<{
  data: SandboxModel
  onClick: MouseEventHandler<HTMLDivElement>
  onDropdown: (key: string, data: SandboxModel) => void
}>

export const SandboxItemCard = memo(
  ({ data, onClick, onDropdown }: SandboxItemCardProps) => {
    const progress = useMemo(() => {
      return ((data?.elapsed / data?.timeout) * 100).toFixed(2)
    }, [data])
    return (
      <div
        className={cn(
          'relative group flex bg-white  border border-light rounded-md cursor-pointer'
        )}
      >
        {data.preview_url ? (
          <Image
            src={data.preview_url}
            className="object-contain"
            width={200}
          />
        ) : (
          <div className="h-[200px] bg-slate-100 text-xs text-secondary flex justify-center items-center">
            这是一张图
          </div>
        )}
        <Dropdown
          menu={{
            onClick: ({ key }) => onDropdown?.(key, data),
            items: [
              {
                label: (
                  <IconText type="danger" iconType="delete-outlined">
                    删除
                  </IconText>
                ),
                key: 'delete',
              },
            ],
          }}
        >
          <div
            className={cn(
              'bg-white py-1 px-2 rounded-md absolute opacity-0 pointer-events-none top-1 right-1 transition-all duration-150',
              'hover:bg-slate-200 hover:text-white',
              'group-hover:opacity-100 group-hover:pointer-events-auto'
            )}
          >
            <FFIcon type="ri-more-line" />
          </div>
        </Dropdown>
        <div className="flex flex-col justify-between flex-1">
          <div className="flex flex-col gap-2 mt-2 p-4">
            <div className="flex gap-2 items-center ">
              <span className="text-md font-light">{data.sandbox_name}</span>
              <DisplayValue
                type="dict"
                dict={SandboxRunStatus}
                tag
                value={data.running_status}
              />
            </div>
            <FieldItem
              label="进展"
              between={false}
              labelClassName="mr-2"
              className="text-xs"
            >
              <span className="text-xs text-secondary">{progress}%</span>
            </FieldItem>
            <DisplayValue
              type="date"
              className="text-secondary text-xs"
              value={data.create_at}
            />
          </div>
          <div onClick={onClick} className="flex py-2 text-sm px-4 ">
            <Button type="primary">进入沙盒</Button>
          </div>
        </div>
      </div>
    )
  }
)
