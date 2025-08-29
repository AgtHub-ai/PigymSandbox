import { createFakeArray, sleep } from '@/utils'

import { Button } from 'antd'
import { DataList } from '.'
import { DataListService } from './types'

type Item = {
  id: string
  name: string
  desc: string
}

const fakeData = createFakeArray(
  (_1, index) => {
    return {
      id: `id-${index}`,
      name: `name-${index}`,
      desc: `desc-${index}`,
    }
  },
  { range: [100, 130] }
)
export const ExampleDataList = () => {
  const service: DataListService<Item> = async ({ pager }) => {
    await sleep(30)
    const res = fakeData.paginate(pager.page, pager.size) as Item[]
    return {
      total: fakeData.total,
      data: res,
    }
  }
  return (
    <div className="w-full h-full ">
      <DataList<Item>
        service={service}
        searchItems={[
          {
            label: '名称',
            name: 'name',
            comp: 'input',
          },
        ]}
        toolbar={{
          left: <Button>新增数据</Button>,
        }}
        contentClassName="grid grid-cols-2 gap-5"
        itemClassName="border p-5 rounded-md"
        renderItems={({ rowData }) => {
          return <div>{rowData.name}</div>
        }}
      />
    </div>
  )
}
