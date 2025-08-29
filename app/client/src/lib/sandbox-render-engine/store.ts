import {
  ActItemModel,
  CharacterSpriteMaterialModel,
  MapState,
  SandboxAgent,
  SandboxModel,
} from '@/types/domains/sandbox.domain'
import {
  AgentActivityRecord,
  GameEventPayload,
  SandboxActItemData,
  StreamPayload,
} from './types'
import { DeepKeyOf, DeepValue } from '@/types/util-types'
import { GameEvents, SandboxSpeed, SandboxStreamType } from './config'
import dayjs, { ConfigType, Dayjs } from 'dayjs'

import { SandboxRenderEngine } from './engine'
import { SandboxRunStatus } from '@/dicts/sandbox-run-status.dict'
import _ from 'lodash'
import { standardTime } from '@/utils'

export type GameState = {
  zoom: number
  movementSpeed: number // pixels per speed
  sandbox?: SandboxModel
  characterSpriteMaterials?: CharacterSpriteMaterialModel[]
  sandboxStatus: string
  runState: MapState
  disableKeyCtrl: boolean
  beganAt: ConfigType
  endAt: ConfigType
  replaySpeed: number
  duration: number
  agentActivities: Record<string, AgentActivityRecord[]>
  actItemStates: SandboxActItemData[]
}

export type StoreChangeEvent = GameEventPayload<{
  key: DeepKeyOf<GameState>
  value: DeepValue<GameState, any>
  newState: GameState
}>

export type ActionRecord = {
  key: string
  value: any
  time: number
}
export const generateRandomHexColor = () => {
  // 生成范围在 0 到 16777215 (0xFFFFFF) 之间的随机数
  const randomColor = Math.floor(Math.random() * 0x1000000)

  // 将随机数转换为十六进制，填充前导零至6位
  return randomColor
}

export class GameStore {
  private data: GameState = {
    zoom: 1,
    actItemStates: [],
    disableKeyCtrl: false,
    duration: 0,
    movementSpeed: 4,
    sandbox: null,
    sandboxStatus: SandboxRunStatus.Pending,
    runState: null,
    beganAt: null,
    endAt: null,
    replaySpeed: SandboxSpeed.Normal,
    agentActivities: null,
  }

  get engine() {
    return SandboxRenderEngine.instance
  }
  constructor(
    sandbox: SandboxModel,
    characterSpriteMaterials: CharacterSpriteMaterialModel[],
    streamType: SandboxStreamType
  ) {
    this.data.sandbox = sandbox
    this.data.characterSpriteMaterials = characterSpriteMaterials

    const beganAt = standardTime(parseInt(sandbox?.begin_at.toString()))

    const currentTime = beganAt.add(Math.round(sandbox?.elapsed), 'seconds')

    this.data.beganAt =
      streamType === SandboxStreamType.Sse ? beganAt : currentTime
    this.data.duration = Math.round(sandbox?.elapsed)
    this.data.endAt = currentTime
    this.data.sandboxStatus = sandbox?.running_status
    this.data.runState = _.cloneDeep(sandbox?.state?.state)
    this.data.agentActivities = {}
  }

  get<T extends DeepKeyOf<GameState>>(key: T) {
    return _.get(this.data, key)
  }
  updateState(
    fn: (
      oldState: DeepValue<GameState, 'runState'>
    ) => DeepValue<GameState, 'runState'>
  ) {
    const key: DeepKeyOf<GameState> = 'runState'
    const oldState = this.get(key)
    this.set(key, fn(_.cloneDeep(oldState)))
  }

  updateAgentActivity(agent: SandboxAgent, payload: StreamPayload) {
    const activityData = this.data.agentActivities
    if (!activityData[agent.agent_id]) {
      activityData[agent.agent_id] = []
    }
    const data: AgentActivityRecord = {
      time: standardTime(payload.simulator_time * 1000),
      agentId: agent.agent_id,
      inspect: agent.inspect,
    }

    activityData[agent.agent_id].push(data)

    this.engine.emit(GameEvents.ActivityChange, data)
    this.set('agentActivities', activityData)
  }
  private createActItemState(actItem: ActItemModel) {
    const data: SandboxActItemData = {
      actItemId: actItem.id,
      color: generateRandomHexColor(),
      region: actItem.region,
      data: actItem,
    }
    return data
  }
  setActItemStates(actItems: ActItemModel[]) {
    const states = actItems.map((item) => {
      const data: SandboxActItemData = this.createActItemState(item)
      return data
    })
    this.set('actItemStates', states)
    console.log(states)
    this.engine.emit(GameEvents.SetActItems, states)
  }
  addActItemState(actItem: ActItemModel) {
    const data: SandboxActItemData = this.createActItemState(actItem)
    const newState = [...this.data.actItemStates, data]
    this.set('actItemStates', newState)

    this.engine.emit(GameEvents.AddActItem, data)
  }
  removeActItemState(actItemId: string) {
    const newState = this.data.actItemStates.filter(
      (item) => item.actItemId !== actItemId
    )
    this.set('actItemStates', newState)
    this.engine.emit(GameEvents.RemoveActItem, actItemId)
  }
  updateActItemState(actItem: ActItemModel) {
    const states = _.cloneDeep(this.data.actItemStates)
    const idx = _.findIndex(states, { actItemId: actItem.id })
    const data: SandboxActItemData = this.createActItemState(actItem)
    if (idx > -1) {
      data.color = states[idx].color
      states[idx] = data
      this.set('actItemStates', states)
      this.engine.emit(GameEvents.UpdateActItem, data)
    }
  }
  set<T extends DeepKeyOf<GameState>>(key: T, value: DeepValue<GameState, T>) {
    _.set(this.data, key, value)
    const data = {
      key,
      value,
      newState: _.cloneDeep(this.data),
    }
    this.engine.emit(GameEvents.StoreChange, data)
  }
}
