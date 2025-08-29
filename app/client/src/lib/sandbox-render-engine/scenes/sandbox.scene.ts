import {
  AddAgentEvent,
  RemoveAgentEvent,
  SandboxActItemData,
  SetInItialStateEvent,
} from '../types'
import { GameEvents, SceneKey } from '../config'
import Phaser, { Types } from 'phaser'

import { ActItemObject } from '../objects/act-item.object'
import { AgentObject } from '../objects/agent.object'
import { GodObject } from '../objects/god.object'
import { MapObject } from '../objects/map.object'
import { SandboxAgent } from '@/types/domains/sandbox.domain'
import { SandboxRenderEngine } from '../engine'
import { StoreChangeEvent } from '../store'
import _ from 'lodash'
import { loadCharacterMaterials } from '../scene.utils'

export class SandboxScene extends Phaser.Scene {
  constructor() {
    super({ key: SceneKey.Sandbox })
  }
  private map: MapObject
  agents: Record<string, AgentObject> = {}
  private god: GodObject = null

  private actItemObjects: Record<string, ActItemObject[]> = {}

  get engine() {
    return SandboxRenderEngine.instance
  }
  get gameStore() {
    return this.engine?.store
  }
  get sandbox() {
    return this.gameStore.get('sandbox')
  }
  get zoom() {
    return this.gameStore.get('zoom')
  }
  get movementSpeed() {
    return this.gameStore.get('movementSpeed')
  }
  get sandboxStatus() {
    return this.gameStore.get('sandboxStatus')
  }
  get runState() {
    return this.gameStore.get('runState')
  }

  get actItems() {
    return this.gameStore.get('actItemStates')
  }
  get disableKeyCtrl() {
    return this.gameStore.get('disableKeyCtrl')
  }
  private getInfo() {
    const { width, height } = this.game.canvas
    const { assets, state } = this.sandbox.state
    const { config } = assets
    const { world } = state
    const centerX = width / 2
    const centerY = height / 2

    const worldWidth = world.width * config.tileWidth
    const worldHeight = world.height * config.tileHeight
    return {
      width,
      height,
      centerX,
      centerY,
      worldWidth,
      worldHeight,
      centerWorldX: worldWidth / 2,
      centerWorldY: worldHeight / 2,
      tileWidth: config.tileWidth,
    }
  }
  private initialGod() {
    const { tileWidth } = this.getInfo()
    this.god = new GodObject(this, 0, 0, tileWidth)

    this.map.colliderWith(this.god)
    this.cameraFollow(this.god)
  }
  private cameraFollow(target: Phaser.GameObjects.GameObject) {
    const camera = this.cameras.main
    camera.startFollow(target)
    const { widthInPixels, heightInPixels } = this.map.getInfo()
    camera.setBounds(0, 0, widthInPixels, heightInPixels)
  }

  private addAgent(agent: SandboxAgent) {
    this.gameStore.updateState((state) => {
      state.characters.agents[agent.agent_id] = agent
      return state
    })

    loadCharacterMaterials(this, agent)

    this.load.once('complete', () => {
      this.createAgent(agent)
    })
    this.load.start()
  }
  private removeAgent(agent: SandboxAgent) {
    this.agents[agent.agent_id].destroy()
    delete this.agents[agent.agent_id]
  }
  listenEvents() {
    this.engine.on(GameEvents.AddAgent, (data: AddAgentEvent) => {
      this.addAgent(data.data)
    })
    this.engine.on(GameEvents.RemoveAgent, (data: RemoveAgentEvent) => {
      this.removeAgent(data.data)
    })

    this.engine.on(GameEvents.SetInitialState, (data: SetInItialStateEvent) => {
      this.gameStore.updateState((state) => {
        return data.data
      })
    })

    this.engine.on(GameEvents.StoreChange, (data: StoreChangeEvent) => {
      if (data.data.key === 'disableKeyCtrl') {
        const value = data.data.value as boolean
        if (value) {
          this.input.keyboard.disableGlobalCapture()
        } else {
          this.input.keyboard.enableGlobalCapture()
        }
      }
    })

    this.engine.on(GameEvents.ReplayFinish, (data: any) => {
      this.stopAgents()
    })

    this.engine.on(GameEvents.WsFinish, (data: any) => {
      this.stopAgents()
    })

    this.engine.on(GameEvents.SetActItems, (data: any) => {
      const states = this.gameStore.get('actItemStates')
      for (const state of states) {
        this.createActItem(state)
      }
    })
    this.engine.on(GameEvents.AddActItem, (data: any) => {
      this.createActItem(data.data)
    })
    this.engine.on(GameEvents.RemoveActItem, (data: any) => {
      this.removeActItem(data.data)
    })
    this.engine.on(GameEvents.UpdateActItem, (data: any) => {
      this.removeActItem(data.data.actItemId)
      this.createActItem(data.data)
    })
  }
  removeActItem(actItemId: string) {
    const objs = this.actItemObjects[actItemId]
    objs.forEach((obj) => {
      obj.destroy()
    })
    delete this.actItemObjects[actItemId]
  }
  createActItem(state: SandboxActItemData) {
    const objs: ActItemObject[] = []
    state.region.forEach(([x, y]) => {
      const actItem = new ActItemObject(this, x, y, this.map.tileWidth, state)
      actItem.setDepth(9)
      objs.push(actItem)
    })
    this.actItemObjects[state.actItemId] = objs
  }
  private stopAgents() {
    Object.values(this.agents).forEach((agent) => {
      agent.finish()
    })
  }

  initialMap() {
    const { config } = this.sandbox.state.assets
    const map = new MapObject(this, config)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.preventDefault()

      const data = map.getMapPointInfo(pointer)

      this.engine.emit(GameEvents.MapClick, data)
    })

    this.map = map
  }

  private createAgent(agentData: SandboxAgent) {
    const agent = new AgentObject(this, agentData, this.map.tileWidth)
    agent.setDepth(10)
    this.agents[agent.id] = agent
  }

  private updateCameraZoom() {
    const { worldHeight, worldWidth, width, height } = this.getInfo()
    const needSetZoom = worldWidth < width || worldHeight < height
    if (needSetZoom) {
      const useWidth = width > height
      const zoom = useWidth ? width / worldWidth : height / worldHeight
      this.cameras.main.setZoom(zoom)
    }
  }
  create() {
    // 加载UI
    this.scene.launch(SceneKey.UIScene)

    // 初始化地图
    this.initialMap()
    // 初始化上帝
    this.initialGod()

    this.updateCameraZoom()

    // 初始化助理
    const { characters } = this.runState
    const agents = characters.agents
    for (const agentData of Object.values(agents)) {
      this.createAgent(agentData)
    }

    this.listenEvents()
    this.engine.emit(GameEvents.Initialized)
  }

  update() {
    this.god.control(this.disableKeyCtrl)
    // this.updateCameraZoom()

    const { characters } = this.runState
    const { agents } = characters

    for (const agentData of Object.values(agents)) {
      const agent = this.agents[agentData.agent_id]
      agent?.update?.(agentData, this.sandboxStatus, this.engine.streamType)
    }
  }
}
