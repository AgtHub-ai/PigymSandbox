import { FFIcon, FieldItem, IconText } from '@/components'
import { MouseEventHandler, memo, useMemo } from 'react'

import { DisplayValue } from '@/components/display-value'
import { Dropdown } from 'antd'
import { ProfileModel } from '@/types/domains/sandbox.domain'
import { SandboxRunStatus } from '@/dicts/sandbox-run-status.dict'
import { cn } from '@/lib/css'

export type ProfileItemCardProps = Partial<{
  data: ProfileModel
  onClick: MouseEventHandler<HTMLDivElement>
  onDropdown: (key: string, data: ProfileModel) => void
}>

export const ProfileItemCard = memo(
  ({ data, onClick, onDropdown }: ProfileItemCardProps) => {
    return (
      <div
        className={cn(
          'relative group bg-white  border border-light rounded-md cursor-pointer'
        )}
      >
        {data.preview_url ? (
          <img
            src={data.preview_url}
            className="w-full h-[200px] object-cover"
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
        <div className="flex flex-col gap-2 mt-2 p-4">
          <div className="flex gap-2 items-center ">
            <span className="text-md font-light">{data.profile_name}</span>
          </div>

          <DisplayValue
            type="date"
            className="text-secondary text-xs"
            value={data.create_at}
          />
        </div>
        <div
          onClick={onClick}
          className="flex py-2 text-sm border-t border-light justify-center"
        >
          <IconText type="primary">进入剧本</IconText>
        </div>
      </div>
    )
  }
)
