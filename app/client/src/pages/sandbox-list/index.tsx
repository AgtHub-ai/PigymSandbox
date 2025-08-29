import { ApiFun, ApiResult, PagerResponse } from '@/types/domains/base'
import {
  BaseFloat,
  BaseHeader,
  DataList,
  DataListApi,
  DataListService,
  DetailPageWrap,
  FloatForm,
  FloatFormApi,
  UploadFile,
} from '@/components'
import { Button, message } from 'antd'
import {
  DeleteSandboxDto,
  PageQuerySandboxDto,
  ProfileModel,
  SandboxModel,
} from '@/types/domains/sandbox.domain'
import { FileInfo, mapFun, nanoid } from '@/utils'
import { useMemo, useRef } from 'react'
import { useRequest, useRoute, useRouter } from '@/hooks'

import { SandboxHelper } from '@/lib/sandbox-helper'
import { SandboxItemCard } from './sandbox-item-card'
import { SandboxMapSource } from '@/dicts/sandbox-map-source.dict'
import { appStorage } from '@/lib/storage'
import { serverApi } from '@/api'

export type SandboxListPageProps = Partial<{}>

const SandboxListPage = ({}: SandboxListPageProps) => {
  const router = useRouter()
  const route = useRoute()

  const { loading, data: profileDetail } = useRequest<
    ApiResult<ProfileModel>,
    ProfileModel
  >(
    async () => {
      const fn = serverApi.getProfileDetail as ApiFun<ProfileModel, any>
      return fn({ profile_id: route.params.profileId })
    },
    {
      initialLoading: true,
      initialValue: null,
      transform: (data) => data.data.data,
    }
  )

  const dataListRef = useRef<DataListApi<SandboxModel>>(null)
  const service: DataListService<SandboxModel> = async ({ pager }) => {
    const fn = serverApi.getSandboxList as ApiFun<
      PagerResponse<SandboxModel>,
      PageQuerySandboxDto
    >
    const res = await fn({
      page_num: pager.page,
      page_size: pager.size,
      profile_id: route.params.profileId,
      with_state: false,
    })
    return {
      total: res.data.data.total_items,
      data: res.data.data.data,
    }
  }

  const handleMenuClick = useMemo(() => {
    return mapFun({
      delete: async (data: SandboxModel) => {
        BaseFloat.confirm({
          title: '提示',
          content: '是否删除该项目？',
          onConfirm: async () => {
            const fn = serverApi.deleteSandbox as ApiFun<any, DeleteSandboxDto>
            await fn({
              sandbox_id: data.id,
            })
            message.success('操作成功')
            dataListRef.current?.reset()
          },
        })
      },
    })
  }, [])
  const floatFormRef = useRef<FloatFormApi>(null)
  const formService = async (data: any) => {
    const fn = serverApi.createSandbox as ApiFun<SandboxModel, any>
    const res = await fn({
      ...data,
      profile_id: route.params.profileId,
    })
    const sandbox = res.data.data

    const previewKey = await SandboxHelper.of(sandbox).generatePreviewKey()
    await serverApi.updateSandbox({
      sandbox_id: sandbox.id,
      preview_key: previewKey,
    })
  }
  return (
    <DetailPageWrap
      hasFooter={false}
      title="沙盒列表"
      onBack="/profile"
      className="h-full flex flex-col w-full    bg-light overflow-hidden"
      headerExtra={
        <Button type="primary" onClick={() => floatFormRef.current?.open()}>
          创建沙盒
        </Button>
      }
    >
      <FloatForm
        ref={floatFormRef}
        initialValue={{
          name: '',
          file_key: '',
          map_source: SandboxMapSource.Tiled,
        }}
        onSuccess={(res) => {
          dataListRef.current?.reset()
        }}
        service={formService}
        floatProps={{ title: '创建沙盒', maskClosable: false }}
        formProps={{ layout: 'vertical' }}
        items={[
          {
            name: 'name',
            label: '名称',
            comp: 'input',
            rules: [{ required: true, message: '请输入名称' }],
            props: {
              maxLength: 128,
            },
          },
          {
            name: 'timeout',
            label: '时长（单位：秒）',
            comp: 'number',
            rules: [{ required: true }],
            props: {
              maxLength: 128,
              min: 0,
              precision: 0,
              style: {
                width: '100%',
              },
            },
          },
        ]}
      />
      <div className="flex gap-2 h-full bg-white">
        <div className="w-1/4  shrink-0 p-5 border-r border-light ">
          <img
            src={profileDetail?.preview_url}
            className="w-full object-cover"
          />
          <div className=" text-secondary text-lg mt-2">
            {profileDetail?.profile_name}
          </div>
        </div>
        <div className="flex-1 p-5">
          <DataList<SandboxModel>
            service={service}
            ref={dataListRef}
            hasSearch={false}
            contentClassName="grid grid-cols-1 md:grid-cols-2 gap-5 "
            renderItems={({ rowData }) => {
              return (
                <SandboxItemCard
                  onClick={() => {
                    router.push(
                      `/profile/${route.params.profileId}/sandbox/${rowData.id}/live`
                    )
                  }}
                  data={rowData}
                  onDropdown={handleMenuClick}
                />
              )
            }}
          />
        </div>
      </div>
    </DetailPageWrap>
  )
}

export default SandboxListPage
