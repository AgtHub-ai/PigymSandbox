import {
  ActItemState,
  ConversationChangeEvent,
  ConversationChangeEventData,
  SandboxConversation,
  SandboxMessageItem,
  StreamPayload,
} from './types'
import { GameEvents, SandboxStreamType } from './config'
import {
  MapState,
  SandboxAgent,
  SandboxState,
} from '@/types/domains/sandbox.domain'
import dayjs, { ConfigType, Dayjs } from 'dayjs'
import { parseJson, standardTime } from '@/utils'
import { serverUrl, socketUrl } from '../constants'

import { AppResponse } from '@/types/domains/base'
import { SandboxRenderEngine } from './engine'
import { SandboxRunStatus } from '@/dicts/sandbox-run-status.dict'
import _ from 'lodash'
import { fetchEventSource } from '@microsoft/fetch-event-source'
import { nanoid } from 'nanoid'

export class SandboxStream {
  private socket: WebSocket
  private connected = false
  private socketUrl = socketUrl + '/ws/state'
  private sseAborter: AbortController
  constructor(private type: SandboxStreamType) {}
  get engine() {
    return SandboxRenderEngine.instance
  }
  get store() {
    return this.engine.store
  }
  get sandbox() {
    return this.store.get('sandbox')
  }

  get events() {
    return this.engine.events
  }

  connect() {
    switch (this.type) {
      case SandboxStreamType.Ws:
        this.connectSocket()
        break
      case SandboxStreamType.Sse:
        this.connectSSE()
        break
      default:
        break
    }
  }
  private parseSSEData(data: any) {
    data = parseJson(data, {}, (err) => {
      console.log('解析失败', err)
    })
    data = parseJson(data)
    if (_.has(data, 'assets') && _.has(data, 'state') && _.has(data, 'grid')) {
      return {
        type: 'initial',
        data,
      }
    }
    if (_.has(data, 'status') && (data as any).status === 'finished') {
      return {
        type: 'finished',
      }
    }
    return {
      type: 'update',
      data,
    }
  }

  async connectSSE() {
    const beganAt = this.store.get('sandbox.begin_at')

    const speed = this.store.get('replaySpeed')
    await this.startWithSSE(beganAt, speed)
  }
  async startAt(moment: ConfigType, speed: number) {
    this.stopSSE()
    this.store.set('beganAt', moment)
    this.store.set('replaySpeed', speed)

    this.conversations = {}
    await this.startWithSSE(standardTime(moment).unix(), speed)
  }
  async stopSSE() {
    this.sseAborter?.abort()
    this.connected = false
    this.engine.emit(GameEvents.Stop)
  }
  async playSSE() {
    const beganAt = this.store.get('beganAt')
    const speed = this.store.get('replaySpeed')
    await this.startWithSSE(beganAt, speed)
    this.engine.emit(GameEvents.Play)
  }
  private async startWithSSE(start: ConfigType, speed: number) {
    const abort = new AbortController()
    this.sseAborter = abort
    const url = `${serverUrl}/sandbox/replay`

    await fetchEventSource(url, {
      method: 'POST',
      body: JSON.stringify({
        sandbox_id: this.sandbox.id,
        begin_at: start,
        speed: speed,
      }),
      headers: {
        'Content-Type': 'application/json',
      },
      signal: abort.signal,
      openWhenHidden: false,
      onmessage: (event) => {
        let { type, data } = this.parseSSEData(event.data)
        if (type === 'initial') {
          this.connected = true
          const initialData = data as SandboxState
          this.engine.emit(GameEvents.SetInitialState, initialData.state)
        } else if (type === 'update') {
          let payload = data as StreamPayload
          if (payload.agent) {
            this.updateAgent(payload.agent, payload)
          }
          if (!_.isEmpty(payload.conv)) {
            this.updateConversationMessage(payload)
          }
          if (payload.actitem) {
            this.updateActItemState(payload.actitem)
          }
        } else if (type === 'finished') {
          this.engine.emit(GameEvents.ReplayFinish)
          this.store.set('sandboxStatus', SandboxRunStatus.Paused)
          console.log('技术')
          this.disconnect()
        }
      },

      onerror: (error) => {
        this.connected = false
      },
    })
  }
  private timer = null
  private stopTick() {
    clearInterval(this.timer)
    this.timer = null
  }
  private updateActItemState(actItemState: ActItemState) {
    if (_.isEmpty(actItemState)) return null
    this.engine.emit(GameEvents.ActItemStateChange, actItemState)
  }
  private startTick() {
    this.stopTick()
    this.timer = setInterval(() => {
      const duration = this.store.get('duration')
      const newDuration = duration + 1

      this.store.set('duration', newDuration)
    }, 1000)
  }
  connectSocket() {
    const beganAt = this.store.get('sandbox.begin_at')
    const duration = this.store.get('duration')

    const newBeganAt = standardTime(parseInt(beganAt.toString())).add(
      duration,
      'seconds'
    )
    this.store.set('beganAt', newBeganAt)

    const socket = new WebSocket(
      this.socketUrl + '?sandbox_id=' + this.sandbox.id
    )
    socket.onopen = () => {
      this.connected = true
      console.log('connected ws')
      this.startTick()
    }
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data) as Record<string, any>
      const payload = data as StreamPayload

      if (_.has(data, 'status')) {
        this.engine.emit(GameEvents.WsFinish)
        this.store.set('sandboxStatus', SandboxRunStatus.Paused)
      } else {
        if (payload.agent) {
          this.updateAgent(payload.agent, payload)
        }
        if (!_.isEmpty(payload.conv)) {
          this.updateConversationMessage(payload)
        }
        if (payload.actitem) {
          this.updateActItemState(payload.actitem)
        }
      }
    }
    socket.onclose = () => {
      this.connected = false
    }
    this.socket = socket
  }

  conversations: Record<string, SandboxConversation> = {}
  updateConversationMessage(payload: StreamPayload) {
    const { session_id, simulator_time, conv } = payload
    let conversation = this.conversations[session_id]
    let time = standardTime(parseInt(simulator_time.toString()))
    if (!conversation) {
      conversation = {
        sessionId: session_id,
        name: `对话${Object.keys(this.conversations).length + 1}`,
        agentIds: [],
        messages: [],
        createdAt: time,
      }
      this.conversations[session_id] = conversation
    }
    const message: SandboxMessageItem = {
      id: nanoid(),
      agentId: conv.agent_id,
      content: conv.content,
      time,
      sessionId: session_id,
    }
    console.log(conversation)
    conversation.messages.push(message)

    if (!conversation.agentIds.includes(conv.agent_id)) {
      conversation.agentIds.push(conv.agent_id)
    }

    const eventData: ConversationChangeEventData = {
      message,
      conversation: conversation,
      conversations: _.chain(this.conversations)
        .values()
        .orderBy('createdAt', 'asc')
        .value(),
    }
    this.engine.emit(GameEvents.ConversationChange, _.cloneDeep(eventData))
  }
  updateAgent(agent: SandboxAgent, payload: StreamPayload) {
    this.store.updateState((state) => {
      state.characters.agents[agent.agent_id] = agent
      return state
    })

    this.store.updateAgentActivity(agent, payload)
    this.events.emit(GameEvents.AgentChange, agent)
  }
  disconnect() {
    if (this.socket) {
      console.log('disconnect ws')
      this.stopTick()
      this.socket.close()
      this.socket = null
    }
    if (this.sseAborter) {
      console.log('disconnect sse')
      this.sseAborter.abort()
      this.sseAborter = null
    }
  }
}
