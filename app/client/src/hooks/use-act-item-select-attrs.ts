import { ApiFun, ApiResult } from '@/types/domains/base'
import { UseRequestOptions, useRequest } from './use-request'

import _ from 'lodash'
import { createOptionByArray } from '@/utils'
import { serverApi } from '@/api'
import { useMemo } from 'react'

export type UseActItemSelectAttrs = {} & UseRequestOptions

export const useActItemSelectAttrs = (
  sandboxId: string,
  opts?: UseActItemSelectAttrs
) => {
  const { data, loading, run } = useRequest<ApiResult<string[]>, string[]>(
    () => {
      const fn = serverApi.getActItemSelectableAttrs as ApiFun<string[], any>
      return fn({ sandbox_id: sandboxId })
    },
    {
      transform: (res) => res.data.data,
      initialValue: [],
      ..._.omit(opts, 'transform', 'initialValue'),
    }
  )
  const options = useMemo(() => {
    return createOptionByArray(data)
  }, [data])
  return {
    options,
    data,
    loading,
    run,
  }
}
