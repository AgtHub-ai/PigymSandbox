import { MapConfig } from '@/types/domains/sandbox.domain'
import _ from 'lodash'

export class MapObject {
  colliderLayer: Phaser.Tilemaps.TilemapLayer
  map: Phaser.Tilemaps.Tilemap

  get tileWidth() {
    return this.map.tileWidth
  }

  constructor(private scene: Phaser.Scene, private mapConfig: MapConfig) {
    this.loadMap()
  }
  private loadMap() {
    const config = this.mapConfig
    // 初始化地图
    const map = this.scene.make.tilemap({ key: config.key })

    // 设置地图边界
    this.scene.physics.world.setBounds(
      0,
      0,
      map.widthInPixels,
      map.heightInPixels
    )

    // 处理瓦片集
    const tileset_group = []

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
        tileset_group.push(tileset)
      }
    })

    // 渲染地图层
    const layers: Record<string, Phaser.Tilemaps.TilemapLayer> = {}
    map.layers
      .filter((item) => {
        return item.visible || item.name === config.collisionLayer
      })
      .forEach((item) => {
        const layer = map.createLayer(item.name, tileset_group, 0, 0)
        layers[item.name] = layer
      })

    // 识别到碰撞层
    const collisionLayer = _.get(layers, config.collisionLayer)

    if (collisionLayer) {
      // 设置碰撞层
      collisionLayer.setDepth(-1)
      // 让所有都能碰撞
      collisionLayer.setCollisionByExclusion([-1])
      this.colliderLayer = collisionLayer
    }
    this.map = map
  }

  colliderWith(target: Phaser.GameObjects.GameObject) {
    this.scene.physics.add.collider(target, this.colliderLayer)
  }

  getInfo() {
    const { tileHeight, tileWidth } = this.mapConfig
    const { widthInPixels, heightInPixels } = this.map
    return {
      tileHeight,
      tileWidth,
      widthInPixels,
      heightInPixels,
    }
  }

  getMapPointInfo(pointer: Phaser.Input.Pointer) {
    // 获取鼠标在世界坐标系中的坐标
    const worldX = pointer.worldX
    const worldY = pointer.worldY

    // 如果需要获取瓦片坐标，可以使用tilemap的方法
    const tileX = this.map.worldToTileX(worldX)
    const tileY = this.map.worldToTileY(worldY)
    return {
      worldX,
      worldY,
      tileX,
      tileY,
    }
  }
}
