import {
  ActItemModel,
  MapState,
  SandboxAgent,
  SandboxPlayer,
  ThinkData,
} from '@/types/domains/sandbox.domain'
import { ConfigType, Dayjs } from 'dayjs'

export type GameEventPayload<T> = {
  type: string
  data?: T
}

export type SandboxActItemData = {
  actItemId: string
  color: number
  region: Array<number[]>
  data: ActItemModel
}

export type AddAgentEvent = GameEventPayload<SandboxAgent>
export type SetInItialStateEvent = GameEventPayload<MapState>
export type RemoveAgentEvent = GameEventPayload<SandboxAgent>
export type ActItemState = {
  actitem_id: string
  state: Record<string, any>
}
export type StreamPayload = {
  session_id: string
  conv: {
    agent_id: string
    content: string
  }
  agent: SandboxAgent
  player: SandboxPlayer
  actitem: ActItemState
  simulator_time: number
}

export type MapClickEvent = GameEventPayload<{
  worldX: number
  worldY: number
  tileX: number
  tileY: number
}>

export type AgentActivityChangeEvent = GameEventPayload<AgentActivityRecord>

// 活动
export type AgentActivityRecord = {
  time: Dayjs
  agentId: string
  inspect: ThinkData
}

export type SandboxMessageItem = {
  id: string
  agentId: string
  content: string
  time: ConfigType
  sessionId: string
}

export type SandboxConversation = {
  sessionId: string
  name: string
  agentIds: string[]
  messages: SandboxMessageItem[]
  createdAt: Dayjs
}

export type ConversationChangeEventData = {
  message: SandboxMessageItem
  conversation: SandboxConversation
  conversations: SandboxConversation[]
}

export type ConversationChangeEvent =
  GameEventPayload<ConversationChangeEventData>
