import {
  ActItemModel,
  AddSandboxCharacterDto,
  BaseActItemDto,
  CreateActItemDto,
  LLMTestModel,
  PageQueryActItemDto,
  RemoveActItemDto,
  RemoveSandboxCharacterDto,
  SandboxAgent,
  SandboxCharacterModel,
  UpdateActItemDto,
} from '@/types/domains/sandbox.domain'
import {
  ActItemState,
  AgentActivityChangeEvent,
  ConversationChangeEvent,
  MapClickEvent,
  SandboxActItemData,
} from '@/lib/sandbox-render-engine/types'
import {
  ApiFun,
  ApiPageResult,
  ApiResult,
  PagerResponse,
} from '@/types/domains/base'
import { BaseFloat, FloatForm, FloatFormApi } from '@/components'
import {
  GameEvents,
  SandboxStreamType,
} from '@/lib/sandbox-render-engine/config'
import { UseBaseFormSubmitData, useRequest, useResettable } from '@/hooks'
import _, { set } from 'lodash'
import {
  emitSandboxLayoutEvent,
  useSandboxLayoutBus,
} from '@/layouts/sandbox-layout/sandbox-layout-bus'
import { listToMapWith, parseJson, saveAsJson } from '@/utils'
import { useEffect, useMemo, useRef } from 'react'

import { SandboxHelper } from '@/lib/sandbox-helper'
import { SandboxRenderEngine } from '@/lib/sandbox-render-engine/engine'
import { SandboxRunStatus } from '@/dicts/sandbox-run-status.dict'
import { appStorage } from '@/lib/storage'
import { createStore } from 'hox'
import { serverApi } from '@/api'
import { useImmer } from 'use-immer'
import { useSandboxStore } from '@/store/sandbox.store'
import { useSandboxStream } from '@/hooks/use-sandbox-stream'

export type ImportScheme = Omit<
  AddSandboxCharacterDto,
  'character_name' | 'pos' | 'sprite_id' | 'sandbox_id'
>

export const [useSandboxLiveStore, SandboxLiveProvider] = createStore(() => {
  const { sandbox, characterSpriteMaterials } = useSandboxStore()
  const {
    data: state,
    setData: setState,
    reset: resetState,
  } = useResettable({
    selectedAgentId: '',
    isInitialized: false,
    sandboxStatus: null,
    whetherRun: false,
    actItemColorMap: {},
    conversations: [],
  })

  const [agents, setAgents] = useImmer<SandboxAgent[]>([])

  const hasAgents = useMemo(() => {
    return !_.isEmpty(agents)
  }, [agents])
  const rootRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<SandboxRenderEngine>(null)

  // 检查是否有障碍物
  const grid = useMemo(() => {
    return sandbox?.state?.grid?.collision?.grid
  }, [sandbox])
  const maxSize = useMemo(() => {
    return {
      x: grid?.[0]?.length || 0,
      y: grid?.length || 0,
    }
  }, [grid])

  const checkHasObstacle = (tileX: number, tileY: number) => {
    const collisionPos = grid?.[tileY]?.[tileX]

    return collisionPos !== 0
  }
  const { data: activityMap, addActivity, resetActivity } = useSandboxStream()

  const initialEngine = () => {
    const engine = SandboxRenderEngine.create(
      rootRef.current,
      sandbox,
      characterSpriteMaterials,
      SandboxStreamType.Ws
    )
    const sandboxAgents = Object.values(
      sandbox?.state?.state?.characters?.agents || {}
    )
    setAgents(sandboxAgents)
    engine.on(GameEvents.ActivityChange, (data: AgentActivityChangeEvent) => {
      addActivity(data.data)
    })
    engine.on(GameEvents.Initialized, () => {
      setState((d) => {
        d.isInitialized = true
        d.whetherRun = sandbox?.elapsed > 0
        d.sandboxStatus = sandbox?.running_status
      })
      rootRef.current.focus()
      fetchActItems()
    })

    engine.on(GameEvents.AgentChange, (agent: SandboxAgent) => {
      setAgents((d) => {
        const index = _.findIndex(d, { agent_id: agent.agent_id })
        if (index > -1) {
          d[index] = agent
        }
      })
    })

    engine.on(GameEvents.ActItemStateChange, (data: any) => {
      const payload = data.data as ActItemState

      setActItems((d) => {
        const index = _.findIndex(d, { id: payload.actitem_id })
        if (index > -1) {
          d[index].state = payload.state
        }
      })
    })

    engine.on(
      GameEvents.ConversationChange,
      (data: ConversationChangeEvent) => {
        setState((d) => {
          d.conversations = data.data.conversations
        })
      }
    )

    engine.on(GameEvents.WsFinish, () => {
      emitSandboxLayoutEvent('finish', sandbox?.id)
      setState((d) => {
        d.sandboxStatus = SandboxRunStatus.Paused
      })
    })

    engine.on(GameEvents.MapClick, (data: MapClickEvent) => {
      setState((d) => {
        if (!d.whetherRun) {
          const { tileX, tileY } = data.data

          if (checkHasObstacle(tileX, tileY)) return
          FloatForm.quickGetFormData(
            '选择添加类型',
            [
              {
                name: 'type',
                comp: 'radio',
                label: '类型',
                props: {
                  options: [
                    { label: '智能体', value: 'agent' },
                    { label: '交互物品', value: 'arcItem' },
                  ],
                },
                rules: [{ required: true }],
              },
            ],
            {
              successTip: '',
            }
          ).then((res) => {
            handleDisableGameKeyboard(true)
            switch (res.type) {
              case 'agent':
                addAgentFloatForm.current?.open({
                  pos: [tileX, tileY],
                })
                break

              case 'arcItem':
                actItemFloatFormRef.current?.open({
                  region: [tileX, tileY],
                })
                break
            }
          })
        }
      })
    })

    engine.on(GameEvents.SetActItems, (data) => {
      const states = data.data as SandboxActItemData[]
      const rawMap = listToMapWith(states, 'actItemId', 'color')
      const colorMap = _.mapValues(rawMap, (item) => {
        return `#${item.toString(16)}`
      })
      setState((d) => {
        d.actItemColorMap = colorMap
      })
    })

    engine.on(GameEvents.AddActItem, (data) => {
      const { actItemId, color } = data.data
      setState((d) => {
        d.actItemColorMap[actItemId] = `#${color.toString(16)}`
      })
    })

    engineRef.current = engine

    if (!_.isEmpty(sandboxAgents)) {
      handleAgentClick(_.head(sandboxAgents)?.agent_id)
    }
  }
  const destroyEngine = () => {
    engineRef.current.destroy?.()
    engineRef.current = null
  }
  useEffect(() => {
    initialEngine()
    return () => {
      destroyEngine()
    }
  }, [])

  useSandboxLayoutBus('reset', () => {
    resetState()
    destroyEngine()
    initialEngine()
    resetActivity()
  })

  useSandboxLayoutBus('start', () => {
    setState((d) => {
      d.whetherRun = true
      d.sandboxStatus = SandboxRunStatus.Running
    })
    engineRef.current.run()
  })
  useSandboxLayoutBus('pause', () => {
    setState((d) => {
      d.sandboxStatus = SandboxRunStatus.Paused
    })
    engineRef.current.pause()
  })

  const handleAgentClick = (agentId: string) => {
    setState((d) => {
      d.selectedAgentId = agentId
    })
    engineRef.current.control.centerAgent(agentId)
  }

  const addAgentFloatForm = useRef<FloatFormApi>(null)

  const addAgentService = async (params: AddSandboxCharacterDto) => {
    const fn = serverApi.addSandboxAgent as ApiFun<
      SandboxCharacterModel,
      AddSandboxCharacterDto
    >
    const payload: AddSandboxCharacterDto = {
      ...params,
      sandbox_id: sandbox.id,
    }
    // if (payload.llm) {
    //   payload.llm.model_kwargs = parseJson(
    //     payload?.llm?.model_kwargs as string,
    //     {}
    //   )
    // }

    const res = await fn(payload)
    return res.data.data
  }

  const updateSandboxPreview = async (agents: SandboxAgent[]) => {
    const previewKey = await SandboxHelper.of(
      sandbox,
      agents,
      characterSpriteMaterials
    ).generatePreviewKey()

    await serverApi.updateSandbox({
      sandbox_id: sandbox.id,
      preview_key: previewKey,
    })
  }
  const handleAddAgentSuccess = (
    res: UseBaseFormSubmitData<AddSandboxCharacterDto, SandboxCharacterModel>
  ) => {
    const { result } = res
    const sandboxAgent: SandboxAgent = {
      agent_id: result.id,
      name: result.character_name,
      sprite_id: result.sprite_id,
      attrs: {},
      direction: result.init_direction,
      position: result.init_pos,
    }
    const newAgents = [...agents, sandboxAgent]
    setAgents(newAgents)

    engineRef.current.emit(GameEvents.AddAgent, sandboxAgent)
    updateSandboxPreview(newAgents)
  }
  const handleDisableGameKeyboard = (value: boolean) => {
    engineRef.current.control.changeKeyCtrl(value)
  }

  const handleDeleteAgent = (agent: SandboxAgent) => {
    BaseFloat.confirm({
      title: '删除',
      content: `确定删除${agent.name}吗?`,
      onConfirm: async () => {
        const characterId = agent.agent_id
        const fn = serverApi.removeSandboxAgent as ApiFun<
          any,
          RemoveSandboxCharacterDto
        >
        await fn({
          character_id: characterId,
        })
        const newAgents = agents.filter((item) => item.agent_id !== characterId)
        setAgents(newAgents)
        engineRef.current.emit(GameEvents.RemoveAgent, agent)
        updateSandboxPreview(newAgents)
      },
    })
  }

  const actItemFloatFormRef = useRef<FloatFormApi>(null)
  const {
    data: actItems,
    setData: setActItems,
    run: fetchActItems,
  } = useRequest<ApiPageResult<ActItemModel>, ActItemModel[]>(
    async () => {
      const fn = serverApi.pageQueryActItemList as ApiFun<
        PagerResponse<ActItemModel>,
        PageQueryActItemDto
      >
      const res = await fn({
        page_num: 1,
        page_size: 9999,
        sandbox_id: sandbox.id,
      })
      return res
    },
    {
      initialValue: [],
      transform: (res) => {
        const list = res.data.data.data
        return list.map((item) => {
          item.state = _.cloneDeep(item.init_state)
          return item
        })
      },
      manual: true,
      onSuccess: (data) => {
        engineRef.current.store.setActItemStates(data)
      },
    }
  )

  const actItemFloatFormService = async (params: CreateActItemDto) => {
    const payload: BaseActItemDto = {
      ...params,
      region: [params.region as unknown as string[]],
      sandbox_id: sandbox.id,
    }
    const createFn = serverApi.createActItem as ApiFun<
      ActItemModel,
      CreateActItemDto
    >
    const updateFn = serverApi.updateActItem as ApiFun<
      ActItemModel,
      UpdateActItemDto
    >
    const prom = payload.id
      ? updateFn({
          ..._.omit(payload, 'id'),
          actitem_id: payload.id,
        })
      : createFn(payload)

    const res = await prom
    return res.data.data
  }
  const handleAddActItemSuccess = (
    res: UseBaseFormSubmitData<CreateActItemDto, ActItemModel>
  ) => {
    const { result } = res

    setActItems((d) => {
      if (result) {
        const newActItem = _.cloneDeep(result)
        const idx = _.findIndex(d, { id: newActItem.id })
        newActItem.state = _.cloneDeep(result.init_state)
        if (idx > -1) {
          d.splice(idx, 1, newActItem)

          engineRef.current.store.updateActItemState(newActItem)
        } else {
          d.push(newActItem)

          engineRef.current.store.addActItemState(newActItem)
        }
      }
    })
  }

  const handleDeleteActItem = (actItem: ActItemModel) => {
    BaseFloat.confirm({
      title: '删除',
      content: `确定删除${actItem.item_name}吗?`,
      onConfirm: async () => {
        const actItemId = actItem.id
        const fn = serverApi.removeActItem as ApiFun<any, RemoveActItemDto>
        await fn({
          actitem_id: actItemId,
        })
        setActItems((d) => {
          const idx = _.findIndex(d, { id: actItemId })
          if (idx > -1) {
            d.splice(idx, 1)
            engineRef.current.store.removeActItemState(actItemId)
          }
        })
      },
    })
  }

  return {
    handleDeleteActItem,
    actItemFloatFormRef,
    actItems,
    actItemFloatFormService,
    handleAddActItemSuccess,

    activityMap,
    grid,
    maxSize,
    handleDeleteAgent,
    checkHasObstacle,
    handleDisableGameKeyboard,
    rootRef,
    agents,
    hasAgents,
    addAgentFloatForm,
    sandbox,
    addAgentService,
    state,
    handleAddAgentSuccess,
    handleAgentClick,
  }
})
