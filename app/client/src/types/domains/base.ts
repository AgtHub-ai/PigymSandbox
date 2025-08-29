import { AxiosResponse } from 'axios'
import { RequestFunction } from '@/utils'

export interface AppResponse<T extends unknown = unknown> {
  errcode: 0 | -1 | number
  errmsg?: string
  detail?: string
  x_request_id: string
  data?: T
}

export type AppPageResponse<T extends unknown = unknown> = AppResponse<{
  total_items: number
  total_pages: number
  data: T[]
}>

export type PagerResponse<T extends unknown = unknown> = {
  total_items: number
  total_pages: number
  data: T[]
}

export type ApiResult<T> = AxiosResponse<AppResponse<T>>
export type ApiPageResult<T> = AxiosResponse<AppPageResponse<T>>
export type ApiFun<
  Result,
  Params extends Record<string, any> = Record<string, any>
> = RequestFunction<AppResponse<Result>, Params>

export type BaseModel = {
  id: string
  /**
   * Create At，创建时间
   */
  create_at?: number
  /**
   * Create By，创建人ID
   */
  create_by?: string
  /**
   * Delete At，删除时间
   */
  delete_at?: number
  /**
   * Delete By，删除人ID
   */
  delete_by?: string

  /**
   * Update At，更新时间
   */
  update_at?: number
  /**
   * Update By，更新人ID
   */
  update_by?: string
}

export type BasePageQueryDto = {
  /**
   * Page Num，页码
   */
  page_num?: number
  /**
   * Page Size，每页数量
   */
  page_size?: number
}
