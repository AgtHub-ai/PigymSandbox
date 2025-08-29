import {
  ApiFun,
  ApiPageResult,
  ApiResult,
  PagerResponse,
} from '@/types/domains/base'
import {
  CreateSandboxReportDto,
  DeleteSandboxReportDto,
  PageQuerySandboxReportDto,
  SandboxReportModel,
} from '@/types/domains/sandbox.domain'
import { useMemo, useRef } from 'react'
import { useRefreshEffect, useRequest } from '@/hooks'

import { BaseFloat } from '@/components/base-float'
import { FloatFormApi } from '@/components/float-form'
import { createStore } from 'hox'
import { message } from 'antd'
import { serverApi } from '@/api'
import { useSandboxInfoPanelStore } from '../store'

export const [useSandboxReportListStore, SandboxReportListProvider] =
  createStore(() => {
    const { sandbox, ...props } = useSandboxInfoPanelStore()
    const { data, run, loading } = useRequest<
      ApiPageResult<SandboxReportModel>,
      PagerResponse<SandboxReportModel>
    >(
      async () => {
        const fn = serverApi.getSandboxReportList as ApiFun<
          PagerResponse<SandboxReportModel>,
          PageQuerySandboxReportDto
        >
        return fn({
          sandbox_id: sandbox.id,
          page_num: 1,
          page_size: 999,
        })
      },
      {
        transform: (res) => res.data.data,
        initialValue: null,
      }
    )
    const reports = useMemo(() => {
      return data?.data ?? []
    }, [data?.data])
    const total = useMemo(() => {
      return data?.total_items
    }, [data?.total_items])

    const refresh = useRefreshEffect(run)
    const floatFormRef = useRef<FloatFormApi>(null)
    const formSvc = async (data: CreateSandboxReportDto) => {
      const fn = serverApi.createSandboxReport as ApiFun<
        any,
        CreateSandboxReportDto
      >
      await fn({
        ...data,
        sandbox_id: sandbox.id,
      })
    }

    const removeSandboxReport = (report: SandboxReportModel) => {
      BaseFloat.confirm({
        title: '警告',
        content: '是否删除该报告？',
        onConfirm: async () => {
          const fn = serverApi.removeSandboxReport as ApiFun<
            any,
            DeleteSandboxReportDto
          >
          await fn({
            report_id: report.id,
          })
          message.success('操作成功')
          refresh()
        },
      })
    }

    return {
      loading,
      reports,
      total,
      floatFormRef,
      refresh,
      formSvc,
      removeSandboxReport,
      ...props,
    }
  })
