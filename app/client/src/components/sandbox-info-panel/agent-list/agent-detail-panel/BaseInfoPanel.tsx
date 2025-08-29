import {
  AgentFovModel,
  GetAgentDetailDto,
  GetAgentFovDto,
  SandboxCharacterModel,
  UpdateSandboxCharacterDto,
} from '@/types/domains/sandbox.domain'
import { ApiFun, ApiResult } from '@/types/domains/base'
import { Image, Switch } from 'antd'
import { useEffect, useMemo } from 'react'
import { useRequest, useResettable } from '@/hooks'
import { useSandboxStore, useSandboxUtils } from '@/store/sandbox.store'

import { EditInfo } from './EditInfo'
import { FieldItem } from '@/components/field-item'
import { Group } from '@/components/group'
import { IconText } from '@/components/icon-text'
import { LLMForm } from '@/components/llm-form'
import { MediaItem } from '@/components/media-item'
import { MonacoEditorProps } from '@/components/MonacoEditor'
import _ from 'lodash'
import { serverApi } from '@/api'
import { useAgentDetailPanelStore } from './store'
import { useImmer } from 'use-immer'

export type BaseInfoPanelProps = Partial<{}>

export const BaseInfoPanel = () => {
  const { agent, fov, canDelete, enablePolling, onAgentDelete, canEdit } =
    useAgentDetailPanelStore()

  const { formatAgentAvatar } = useSandboxUtils()

  const [fovData, setFovData] = useImmer<AgentFovModel>(null)
  const {
    run: fetchFov,
    loading,
    stopPolling,
    polling,
  } = useRequest<ApiResult<AgentFovModel>, AgentFovModel>(
    async (agentId: string) => {
      const fn = serverApi.getAgentFov as ApiFun<AgentFovModel, GetAgentFovDto>
      const res = await fn({
        character_id: agentId,
        render: true,
        pixel: [1000, 1000],
      })
      return res
    },
    {
      manual: true,
      pollingInterval: 3 * 1000,
      transform: (res) => {
        const data = res.data.data
        if (data.image) {
          data.image = 'data:image/gif;base64,' + data.image
        }
        return data
      },
      onSuccess(data, ...args) {
        if (data?.image) {
          setFovData(data)
        }
      },
    }
  )

  useEffect(() => {
    if (fov) {
      stopPolling()
      fetchFov(agent.agent_id).then(() => {
        if (enablePolling) {
          polling(agent.agent_id)
        } else {
          stopPolling()
        }
      })
    }
  }, [agent, fov, enablePolling])

  const {
    run: fetchDetail,
    data: agentDetail,
    setData,
  } = useRequest<ApiResult<SandboxCharacterModel>, SandboxCharacterModel>(
    async () => {
      const fn = serverApi.getAgentDetail as ApiFun<
        SandboxCharacterModel,
        GetAgentDetailDto
      >
      const res = await fn({
        character_id: agent.agent_id,
      })
      return res
    },
    {
      manual: true,
      transform: (res) => {
        const data = res.data.data
        data.attrs = _.isEmpty(agent.attrs) ? data.init_attrs : agent.attrs
        return data
      },
    }
  )

  useEffect(() => {
    setData((d) => {
      if (d && agent.attrs) {
        d.attrs = _.cloneDeep(agent.attrs)
      }
    })
  }, [agent.attrs])

  useEffect(() => {
    fetchDetail()
  }, [agent.agent_id])

  const [autoRefresh, setAutoRefresh] = useImmer(false)
  const handleAutoRefreshChange = (e: boolean) => {
    setAutoRefresh(e)
    if (e) {
      polling(agent.agent_id)
    } else {
      stopPolling()
    }
  }
  const editorOptions: MonacoEditorProps['options'] = {
    lineNumbers: 'off',
    minimap: { enabled: false },
    fontSize: 10,
  }
  return (
    <div className="flex w-full h-full y-scroll flex-col gap-4">
      <div className="flex flex-col gap-2">
        <MediaItem
          className="border-b border-light pb-2"
          imageSize={40}
          src={formatAgentAvatar(agent.sprite_id)}
          title={
            <div className="flex gap-2 text-xs">
              <div>{agent?.name}</div>
            </div>
          }
          desc={
            <span className="text-secondary">
              ({agent?.position?.join(',')})
            </span>
          }
        />
        <div className="flex gap-2 text-xs ">
          {canDelete && (
            <IconText
              type="danger"
              onClick={() => onAgentDelete(agent)}
              iconType="delete-outlined"
            >
              删除
            </IconText>
          )}
        </div>
      </div>
      <div className="shrink-0">
        <LLMForm
          data={agentDetail?.llm}
          canEdit={canEdit}
          onSave={async (data) => {
            const fn = serverApi.updateSandboxAgent as ApiFun<
              any,
              UpdateSandboxCharacterDto
            >
            const payload: any = {
              character_id: agent.agent_id,
              llm: data,
            }
            await fn(payload)
            setData((d) => {
              d.llm = data
            })
          }}
        ></LLMForm>
      </div>

      <div className="shrink-0">
        <EditInfo
          title="属性"
          detailData={agentDetail}
          canEdit={canEdit}
          editField="attrs"
          isJson
          editorProps={{ height: 240, options: editorOptions }}
          onSuccess={(data) => {
            setData(data)
          }}
        />
      </div>
      <div className="shrink-0">
        <EditInfo
          title="信息"
          detailData={agentDetail}
          canEdit={canEdit}
          editField="description"
          editorProps={{
            height: 240,
            language: 'markdown',
            options: editorOptions,
          }}
          onSuccess={(data) => {
            setData(data)
          }}
        />
      </div>
      {/* <div className="shrink-0">
        <EditInfo
          title="记忆"
          detailData={agentDetail}
          canEdit={canEdit}
          editField="memory"
          editorProps={{
            height: 240,
            language: 'markdown',
            options: editorOptions,
          }}
          onSuccess={(data) => {
            setData(data)
          }}
        />
      </div> */}
      {fov && (
        <Group
          titleClassName="!text-xs"
          title="视野"
          contentClassName="!p-0"
          headerClassName="mb-2"
          mark={false}
          headerExtra={
            <div className="flex gap-1 items-center">
              {loading && (
                <span className="text-xs text-secondary">加载中...</span>
              )}
              <Switch
                checkedChildren="自动刷新"
                unCheckedChildren="手动刷新"
                checked={autoRefresh}
                onChange={handleAutoRefreshChange}
              ></Switch>
              {!autoRefresh && (
                <IconText
                  type="primary"
                  iconType="reload-outlined"
                  onClick={() => fetchFov(agent.agent_id)}
                ></IconText>
              )}
            </div>
          }
        >
          <Image width={'100%'} className="w-full" src={fovData?.image} />
        </Group>
      )}
    </div>
  )
}
