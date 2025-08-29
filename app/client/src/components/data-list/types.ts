import { CSSProperties, ReactNode } from 'react'
import { FormItemSchema, FormRenderProps } from '../form-render'

export type DataListSearchData = Record<string, any>

export type DataListPager = {
  page: number
  size: number
}
export type DataListServiceParams = {
  searchData: DataListSearchData
  pager: DataListPager
}

export type DataListServiceResult<T extends Record<string, any>> = {
  data: T[]
  total: number
}

export type DataListService<T extends Record<string, any>> = (
  params: DataListServiceParams
) => Promise<DataListServiceResult<T>> | DataListServiceResult<T>

export type DataListContext<
  T extends Record<string, any> = Record<string, any>
> = {
  rowData: T
  index: number
}

export type DataListApi<T extends Record<string, any> = Record<string, any>> = {
  search: (data?: Record<string, any>) => void
  reset: () => void
  getDataSource: () => T[]
}

export type DataListState<T extends Record<string, any> = Record<string, any>> =
  {
    loading: boolean
    pager: DataListPager
    searchData: DataListSearchData
    total: number
    dataSource: T[]
  }

export type DataListProps<T extends Record<string, any> = Record<string, any>> =
  Partial<{
    hasSearch: boolean
    service: DataListService<T>
    pageSize: number
    searchItems: FormItemSchema[]
    toolbar: Partial<{
      left: ReactNode
      right: ReactNode
    }>
    renderItems: (context: DataListContext<T>) => ReactNode
    rowKey: keyof T & string
    style: CSSProperties
    className: string
    contentClassName: string
    contentStyle: CSSProperties
    itemStyle: CSSProperties
    itemClassName: string
    offsetBottom: number
    searchFormProps: Omit<FormRenderProps, 'items' | 'value' | 'onChange'>
  }>
