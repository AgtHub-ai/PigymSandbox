import { SandboxActItemData } from '../types'
import { Types } from 'phaser'

export class ActItemObject extends Phaser.GameObjects.Rectangle {
  private actItem: SandboxActItemData
  public actItemId: string

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    tileWidth: number,
    data: SandboxActItemData
  ) {
    super(
      scene,
      x * tileWidth + tileWidth / 2,
      y * tileWidth + tileWidth / 2,
      tileWidth,
      tileWidth,
      data.color,
      1
    )
    this.actItemId = data.actItemId
    this.actItem = data
    // @ts-ignore
    scene.add.existing(this)
  }
}
