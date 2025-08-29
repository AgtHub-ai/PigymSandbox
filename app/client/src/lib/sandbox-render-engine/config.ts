import { Events } from 'phaser'
import { createDict } from '@/utils'

export enum GameEvents {
  AddAgent = 'add-agent',
  ZoomChange = 'zoom-change',
  StoreChange = 'store-change',
  MaterialLoaded = 'material-loaded',
  Initialized = 'initialized',
  SetInitialState = 'set-initial-state',
  AgentChange = 'agent-change',
  WsFinish = 'ws-finished',
  ReplayFinish = 'replay-finished',
  Tick = 'tick',
  Destroyed = 'destroyed',
  Stop = 'stop',
  Play = 'play',
  MapClick = 'map-click',
  RemoveAgent = 'remove-agent',
  ActivityChange = 'activity-change',
  SetActItems = 'set-act-items',
  AddActItem = 'add-act-item',
  UpdateActItem = 'update-act-item',
  RemoveActItem = 'remove-act-item',
  ActItemStateChange = 'act-item-state-change',
  ConversationChange = 'conversation-change',
}

export enum SceneKey {
  Preload = 'PreloadScene',
  Sandbox = 'SandboxScene',
  UIScene = 'UIScene',
}

export enum SandboxStreamType {
  Ws = 'ws',
  Sse = 'sse',
}

export const SandboxSpeed = createDict({
  Slow: { label: '0.5', value: 0.5 },
  Normal: { label: '1', value: 1 },
  Fast: { label: '2', value: 2 },
  Times3: { label: '3', value: 3 },
  Times4: { label: '4', value: 4 },
  Times5: { label: '5', value: 5 },
})
