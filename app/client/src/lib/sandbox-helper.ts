import {
  CharacterSpriteMaterialModel,
  ProfileModel,
  SandboxAgent,
  SandboxModel,
} from '@/types/domains/sandbox.domain'
import { hasContentArray, jsonToBlobUrl } from '@/utils'

import { AgentObject } from './sandbox-render-engine/objects/agent.object'
import { Game } from 'phaser'
import _ from 'lodash'
import { appStorage } from './storage'
import { loadCharacterMaterials } from './sandbox-render-engine/scene.utils'

export type SandboxPreviewData = { url: string; blob: Blob }

export class SandboxHelper {
  constructor(
    private entity: SandboxModel | ProfileModel,
    private agents?: SandboxAgent[],
    private materials?: CharacterSpriteMaterialModel[]
  ) {
    this.initial()
  }
  private cb: () => void = null
  private game: Game
  private dom: HTMLDivElement
  static of(
    entity: SandboxModel | ProfileModel,
    agents?: SandboxAgent[],
    materials?: CharacterSpriteMaterialModel[]
  ) {
    return new SandboxHelper(entity, agents, materials)
  }
  private getInfo() {
    const { assets, state } = this.entity.state
    const tileWidth = assets.config.tileWidth
    const worldWidth = state.world.width
    const tileHeight = assets.config.tileHeight
    const worldHeight = state.world.height
    return {
      tileHeight,
      tileWidth,
      worldHeight,
      worldWidth,
      width: tileWidth * worldWidth,
      height: tileHeight * worldHeight,
      baseURL: assets.url,
      materials: assets.materials,
      config: assets.config,
    }
  }
  private createDom() {
    const { width, height } = this.getInfo()
    this.dom = document.createElement('div')
    this.dom.id = 'sandbox-helper'
    document.body.appendChild(this.dom)

    this.dom.style.width = `${width}px`
    this.dom.style.height = `${height}px`
  }
  initial() {
    this.createDom()
    const { width, height, baseURL, materials, config } = this.getInfo()
    const jsonUrl = jsonToBlobUrl(materials)
    const self = this
    const game = new Game({
      type: Phaser.AUTO,
      width: width,
      height: height,
      backgroundColor: '#000000',
      parent: this.dom,
      pixelArt: true,
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { y: 0, x: 0 },
          // debug: true,
        },
      },
      scene: {
        preload() {
          this.load.setBaseURL(baseURL)
          this.load.pack('entity', jsonUrl)
          if (hasContentArray(self.agents)) {
            for (const agent of self.agents) {
              loadCharacterMaterials(this, agent, self.materials)
            }
          }
        },

        create() {
          // 初始化地图
          const map = this.make.tilemap({ key: config.key })

          // 设置地图边界
          this.physics.world.setBounds(
            0,
            0,
            map.widthInPixels,
            map.heightInPixels
          )

          // 处理瓦片集
          const tilesetGroup = []

          map.tilesets.forEach((item) => {
            const key = item.name

            const tileset = map.addTilesetImage(
              item.name,
              key,
              config.tileWidth,
              config.tileHeight,
              0,
              0
            )

            if (tileset) {
              tilesetGroup.push(tileset)
            }
          })

          // 渲染地图层
          const layers: Record<string, Phaser.Tilemaps.TilemapLayer> = {}
          map.layers
            .filter((item) => {
              return item.visible || item.name === config.collisionLayer
            })
            .forEach((item) => {
              const layer = map.createLayer(item.name, tilesetGroup, 0, 0)
              layers[item.name] = layer
            })

          // 识别到碰撞层
          const collisionLayer = _.get(layers, config.collisionLayer)

          if (collisionLayer) {
            // 设置碰撞层
            collisionLayer.setDepth(-1)
            // 让所有都能碰撞
            collisionLayer.setCollisionByExclusion([-1])
          }

          if (hasContentArray(self.agents)) {
            for (const agentData of self.agents) {
              new AgentObject(this, agentData, config.tileWidth)
            }
          }

          this.time.delayedCall(100, () => {
            self.cb()
          })
        },
      },
    })
    this.game = game
  }
  destroy() {
    this.dom.remove()
    this.dom = null
    this.game?.destroy(true)
  }
  async generatePreviewKey() {
    const { blob } = await this.generatePreview()
    const previewKey = `pigym/preview/${this.entity.id}.png`
    await appStorage.uploadWithPresignedUrl(previewKey, blob as File)
    return previewKey
  }
  async generatePreview(): Promise<SandboxPreviewData> {
    return new Promise((resolve, reject) => {
      this.cb = (() => {
        const { width, height } = this.getInfo()
        this.game.renderer.snapshot((img) => {
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')
          ctx.drawImage(img as HTMLImageElement, 0, 0, width, height)
          const url = canvas.toDataURL('image/png')
          canvas.toBlob((blob) => {
            resolve({ url, blob })
            this.destroy()
          })
        })
      }).bind(this)
    })
  }
}
