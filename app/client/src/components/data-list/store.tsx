import { DataListProps, DataListState } from './types'
import { useEffect, useMemo, useRef } from 'react'
import { useRafState, useRefreshEffect } from '@/hooks'

import { Form } from 'antd'
import { FormRendererApi } from '../form-render'
import _ from 'lodash'
import { createStore } from 'hox'
import { useDebounceFn } from 'ahooks'

export const [useDataListStore, DataListProvider] = createStore(
  (props: DataListProps) => {
    const { rowKey, service, pageSize } = props
    const [searchForm] = Form.useForm()
    const searchFormRef = useRef<FormRendererApi>(null)
    const [state, setState] = useRafState<DataListState>({
      pager: {
        page: 1,
        size: pageSize,
      },
      dataSource: [],
      total: 0,
      searchData: {},
      loading: false,
    })

    const mainRef = useRef<HTMLDivElement>(null)

    const fetchData = async () => {
      setState((d) => {
        d.loading = true
      })
      try {
        const data = await service?.({
          pager: state.pager,
          searchData: state.searchData,
        })
        setState((d) => {
          d.loading = false
          d.total = data.total
          d.dataSource = _.uniqBy([...state.dataSource, ...data.data], rowKey)
        })
        handleNext()
      } catch (error) {
        setState((d) => {
          d.loading = false
        })
      }
    }
    const refresh = useRefreshEffect(fetchData, true)

    const handleSearchFormChange = (data: any = {}) => {
      setState((d) => {
        d.searchData = data
      })
    }

    const search = (data: any = {}) => {
      setState((d) => {
        d.searchData = data
      }, false)
      searchForm.setFieldsValue(data)
      handleSearch()
    }
    const handleSearch = () => {
      setState((d) => {
        d.dataSource = []
        d.total = 0
        d.pager = {
          ...d.pager,
          page: 1,
        }
      })
      refresh()
    }

    const reset = () => {
      setState((d) => {
        d.searchData = {}
        d.dataSource = []
        d.total = 0
        d.pager = {
          ...d.pager,
          page: 1,
        }
      }, false)
      refresh()
    }

    const handleReset = () => {
      searchFormRef.current?.reset?.()
      reset()
    }

    const hasMore = useMemo(() => {
      return state.total > state.dataSource.length
    }, [state.total, state.dataSource])

    const handleScroll = useDebounceFn(
      () => {
        const dom = mainRef.current
        const { clientHeight, scrollTop, scrollHeight } = dom
        const target = scrollHeight - props.offsetBottom
        const scrollSize = clientHeight + scrollTop

        if (scrollSize > target && hasMore) {
          setState((d) => {
            d.pager = {
              ...d.pager,
              page: d.pager.page + 1,
            }
          })
          refresh()
        }
      },
      { wait: 100 }
    )

    const handleNext = useRefreshEffect(() => {
      const dom = mainRef.current
      const { clientHeight, scrollTop, scrollHeight } = dom
      if (
        clientHeight + scrollTop > scrollHeight - props.offsetBottom &&
        hasMore
      ) {
        setState((d) => {
          d.pager = {
            ...d.pager,
            page: d.pager.page + 1,
          }
        })
        refresh()
      }
    }, false)

    useEffect(() => {
      const dom = mainRef.current
      if (dom) {
        dom.addEventListener('scroll', handleScroll.run)
        return () => dom.removeEventListener('scroll', handleScroll.run)
      }
    }, [handleScroll.run])

    return {
      search,
      mainRef,
      hasMore,
      searchFormRef,
      handleSearch,
      handleSearchFormChange,
      handleReset,
      searchForm,
      props,
      state,
      refresh,
    }
  }
)
