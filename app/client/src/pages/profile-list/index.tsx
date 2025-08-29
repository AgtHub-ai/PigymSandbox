import { ApiFun, PagerResponse } from '@/types/domains/base'
import {
  BaseFloat,
  BaseHeader,
  DataList,
  DataListApi,
  DataListService,
  FloatForm,
  FloatFormApi,
  UploadFile,
} from '@/components'
import { Button, message } from 'antd'
import {
  DeleteSandboxDto,
  PageQueryProfileDto,
  ProfileModel,
  RemoveProfileDto,
} from '@/types/domains/sandbox.domain'
import { FileInfo, mapFun, nanoid } from '@/utils'
import { useMemo, useRef } from 'react'

import { ProfileItemCard } from './ProfileItemCard'
import { SandboxHelper } from '@/lib/sandbox-helper'
import { SandboxMapSource } from '@/dicts/sandbox-map-source.dict'
import { appStorage } from '@/lib/storage'
import { serverApi } from '@/api'
import { useRouter } from '@/hooks'

export type ProfileListPageProps = Partial<{}>

const ProfileListPage = ({}: ProfileListPageProps) => {
  const router = useRouter()

  const dataListRef = useRef<DataListApi<ProfileModel>>(null)
  const service: DataListService<ProfileModel> = async ({ pager }) => {
    const fn = serverApi.getProfileList as ApiFun<
      PagerResponse<ProfileModel>,
      PageQueryProfileDto
    >
    const res = await fn({
      page_num: pager.page,
      page_size: pager.size,
    })
    return {
      total: res.data.data.total_items,
      data: res.data.data.data,
    }
  }

  const handleMenuClick = useMemo(() => {
    return mapFun({
      delete: async (data: ProfileModel) => {
        BaseFloat.confirm({
          title: '提示',
          content: '是否删除该剧本吗？',
          onConfirm: async () => {
            const fn = serverApi.removeProfile as ApiFun<any, RemoveProfileDto>
            await fn({
              profile_id: data.id,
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
    const fn = serverApi.createProfile as ApiFun<ProfileModel, any>
    const res = await fn(data)
    const profile = res.data.data
    const { blob } = await SandboxHelper.of(profile).generatePreview()
    const previewKey = `pigym/preview/${profile.id}.png`
    await appStorage.uploadWithPresignedUrl(previewKey, blob as File)
    await serverApi.updateProfile({
      profile_id: profile.id,
      preview_key: previewKey,
    })
  }
  return (
    <div className="h-full flex flex-col w-full  gap-2  bg-light overflow-hidden">
      <BaseHeader
        theme="light"
        className="shrink-0 h-[60px]"
        left={
          <div className="flex items-center gap-2">
            <span>项目主页</span>
          </div>
        }
        right={
          <Button type="primary" onClick={() => floatFormRef.current?.open()}>
            创建剧本
          </Button>
        }
      />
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
        floatProps={{ title: '创建剧本', maskClosable: false }}
        formProps={{ layout: 'vertical' }}
        items={[
          {
            name: 'profile_name',
            label: '名称',
            comp: 'input',
            rules: [{ required: true, message: '请输入名称' }],
            props: {
              maxLength: 128,
            },
          },
          {
            label: '地图资源',
            name: 'file_key',
            comp: UploadFile,
            rules: [{ required: true, message: '请上传zip文件' }],
            props: {
              placeholder: '上传zip文件，支持拖拽和粘帖',
              tip: '支持zip格式',
              accept: 'application/zip',
              paste: true,
              formatKey: (info: FileInfo) => {
                return `pigym/origin/${nanoid(5)}${info.md5}${info.ext}`
              },
            },
          },
          {
            name: 'map_source',
            label: '地图源',
            comp: 'select',
            props: {
              options: SandboxMapSource.options,
            },
          },
        ]}
      />
      <div className=" m-5 p-2 bg-white flex-1 rounded-md shadow-sm y-scroll">
        <DataList<ProfileModel>
          service={service}
          ref={dataListRef}
          hasSearch={false}
          contentClassName="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2"
          renderItems={({ rowData }) => {
            return (
              <ProfileItemCard
                onClick={() => {
                  router.push(`/profile/${rowData.id}/sandbox`)
                }}
                data={rowData}
                onDropdown={handleMenuClick}
              />
            )
          }}
        />
      </div>
    </div>
  )
}

export default ProfileListPage
