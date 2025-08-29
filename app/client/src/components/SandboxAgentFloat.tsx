import { ApiFun, ApiResult } from '@/types/domains/base'
import {
  GetAgentDetailDto,
  SandboxAgent,
  SandboxCharacterModel,
} from '@/types/domains/sandbox.domain'
import { forwardRef, useImperativeHandle } from 'react'
import { useFloatForm, useRequest, useResettable } from '@/hooks'

import { BaseFloat } from './base-float'
import { FormRenderer } from './form-render'
import { Spin } from 'antd'
import { serverApi } from '@/api'

export type SandboxAgentFloatProps = Partial<{}>
export type SandboxAgentFloatApi = {
  open: (data: OpenData) => void
  close: () => void
}

export type SandboxAgentFloatState = {
  agent: SandboxAgent
  agentDetail: SandboxCharacterModel
}

export type OpenData = {
  agent: SandboxAgent
}

export const SandboxAgentFloat = forwardRef<
  SandboxAgentFloatApi,
  SandboxAgentFloatProps
>((props, ref) => {
  const {
    data: state,
    setData: setState,
    reset: resetState,
  } = useResettable<SandboxAgentFloatState>({
    agent: null,
    agentDetail: null,
  })

  const {
    form,
    formData,
    setFormData,
    submit,
    resetFormData,
    closeFloat,
    openFloat,
    floatData,
  } = useFloatForm({
    initialValue: {
      description: '',
    },
    service: async () => {},
  })

  const handleOpen = (data: OpenData) => {
    setState((d) => {
      d.agent = data.agent
    })
    fetchDetail(data.agent.agent_id)
  }

  const { loading, run: fetchDetail } = useRequest<
    ApiResult<SandboxCharacterModel>,
    SandboxCharacterModel
  >(
    async (id: string) => {
      const fn = serverApi.getAgentDetail as ApiFun<
        SandboxCharacterModel,
        GetAgentDetailDto
      >
      const res = await fn({
        character_id: id,
      })
      return res
    },
    {
      manual: true,
      transform: (res) => {
        return res.data.data
      },
      onSuccess: (res) => {
        setState((d) => {
          d.agentDetail = res
        })
      },
    }
  )

  useImperativeHandle(
    ref,
    () => {
      return {
        open: handleOpen,
        close: closeFloat,
      }
    },
    [handleOpen, closeFloat]
  )

  return (
    <BaseFloat
      title="角色信息"
      visible={floatData.visible}
      onClose={closeFloat}
      onConfirm={submit}
    >
      <Spin spinning={loading}>
        <FormRenderer
          value={formData}
          onChange={setFormData}
          form={form}
          items={[
            {
              static: true,
              name: 'name',
              display(value, formValue, item) {
                return (
                  <div>
                    <span>{value}</span>
                  </div>
                )
              },
            },
            {
              comp: 'textarea',
              label: '角色描述',
              name: 'description',
            },
          ]}
        />
      </Spin>
    </BaseFloat>
  )
})
