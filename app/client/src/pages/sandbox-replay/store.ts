import {
  ActItemModel,
  PageQueryActItemDto,
  SandboxAgent,
} from '@/types/domains/sandbox.domain'
import {
  ActItemState,
  AgentActivityChangeEvent,
  ConversationChangeEvent,
  SandboxActItemData,
  SetInItialStateEvent,
} from '@/lib/sandbox-render-engine/types'
import { ApiFun, ApiPageResult, PagerResponse } from '@/types/domains/base'
import {
  GameEvents,
  SandboxSpeed,
  SandboxStreamType,
} from '@/lib/sandbox-render-engine/config'
import _, { set } from 'lodash'
import { listToMapWith, standardTime } from '@/utils'
import { useEffect, useRef } from 'react'
import { useRequest, useResettable } from '@/hooks'

import { SandboxRenderEngine } from '@/lib/sandbox-render-engine/engine'
import { createStore } from 'hox'
import { serverApi } from '@/api'
import { useImmer } from 'use-immer'
import { useSandboxStore } from '@/store/sandbox.store'
import { useSandboxStream } from '@/hooks/use-sandbox-stream'

export const [useSandboxReplayStore, SandboxReplayProvider] = createStore(
  () => {
    const { sandbox, characterSpriteMaterials } = useSandboxStore()
    const engineRef = useRef<SandboxRenderEngine>(null)
    const mainRef = useRef<HTMLDivElement>(null)
    const [agents, setAgents] = useImmer<SandboxAgent[]>([])
    const {
      data: state,
      setData: setState,
      reset: resetState,
    } = useResettable({
      selectedAgentId: '',
      isInitialized: false,
      speed: SandboxSpeed.Normal,
      beginAt: null,
      duration: 0,
      now: 0,
      isStop: false,
      actItemColorMap: {},
      conversations: [],
    })
    const { data: activityMap, addActivity, resetActivity } = useSandboxStream()
    const initialEngine = () => {
      const engine = SandboxRenderEngine.create(
        mainRef.current,
        sandbox,
        characterSpriteMaterials,
        SandboxStreamType.Sse
      )
      setAgents(Object.values(sandbox?.state?.state?.characters?.agents))
      engine.on(GameEvents.Initialized, () => {
        setState((d) => {
          d.isInitialized = true
          d.beginAt = standardTime(parseInt(sandbox?.begin_at.toString()))
          d.duration = parseInt(sandbox?.elapsed.toString())
        })
        mainRef.current.focus()
        fetchActItems()
      })
      engine.on(GameEvents.ActivityChange, (data: AgentActivityChangeEvent) => {
        addActivity(data.data)
      })
      engine.on(GameEvents.Tick, (data: any) => {
        setState((d) => {
          d.now += 1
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

      engine.on(GameEvents.ActItemStateChange, (data: any) => {
        const payload = data.data as ActItemState
        setActItems((d) => {
          const index = _.findIndex(d, { id: payload.actitem_id })
          if (index > -1) {
            d[index].state = payload.state
          }
        })
      })
      engine.on(GameEvents.ReplayFinish, (data: any) => {
        setState((d) => {
          // d.isStop = true
          d.now = d.duration
        })
      })
      engine.on(GameEvents.AgentChange, (agent: SandboxAgent) => {
        setAgents((d) => {
          const index = _.findIndex(d, { agent_id: agent.agent_id })
          if (index > -1) {
            d[index] = agent
          }
        })
      })
      engine.on(GameEvents.SetActItems, (data) => {
        const states = data.data as SandboxActItemData[]
        const rawMap = listToMapWith(states, 'actItemId', 'color')
        const colorMap = _.mapValues(rawMap, (item) => {
          return `#${item.toString(16)}`
        })
        console.log('colorMap', colorMap)
        setState((d) => {
          d.actItemColorMap = colorMap
        })
      })
      engine.on(GameEvents.SetInitialState, (data: SetInItialStateEvent) => {
        const ags = data.data.characters.agents
        setAgents(Object.values(ags))
      })
      engineRef.current = engine
    }
    const destroyEngine = () => {
      engineRef.current.destroy?.()
      engineRef.current = null
    }
    useEffect(() => {
      if (mainRef.current) {
        initialEngine()
        console.log('initialEngine')
      }
      return () => {
        destroyEngine()
      }
    }, [])
    const handleAgentClick = (agentId: string) => {
      setState((d) => {
        d.selectedAgentId = agentId
      })
      engineRef.current.control.centerAgent(agentId)
    }
    const handleSpeedChange = (speed: number) => {
      setState((d) => {
        d.speed = speed
      })
      const moment = standardTime(state.beginAt).add(state.now, 'seconds')
      engineRef.current.stream.startAt(moment, speed)
    }
    const handlePlay = () => {
      setState((d) => {
        d.isStop = false
      })
      engineRef.current.stream.playSSE()
    }
    const handleStop = () => {
      setState((d) => {
        d.isStop = true
      })
      engineRef.current.stream.stopSSE()
    }
    const handleProgressClick = (now: number) => {
      setState((d) => {
        d.now = now
        d.conversations = []
      })

      const moment = standardTime(state.beginAt).add(now, 'seconds')
      resetActivity()
      engineRef.current.stream.startAt(moment, state.speed)
    }
    const handleTimeClick = (time: string) => {
      time = time.replace(/\.\d*/, '')

      const now = standardTime(time).diff(
        standardTime(state.beginAt),
        'seconds'
      )
      console.log(now)
      handleProgressClick(now)
    }
    const replay = () => {
      setState((d) => {
        d.now = 0
      })
      const moment = standardTime(state.beginAt)
      engineRef.current.stream.startAt(moment, state.speed)
    }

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
        manual: true,
        transform: (res) => {
          const list = res.data.data.data
          return list.map((item) => {
            item.state = _.cloneDeep(item.init_state)
            return item
          })
        },
        onSuccess(data, ...args) {
          engineRef.current.store.setActItemStates(data)
        },
      }
    )

    return {
      replay,
      handlePlay,
      handleStop,
      handleSpeedChange,
      handleAgentClick,
      handleProgressClick,
      handleTimeClick,
      activityMap,
      sandbox,
      state,
      mainRef,
      engineRef,
      agents,
      actItems,
    }
  }
)
