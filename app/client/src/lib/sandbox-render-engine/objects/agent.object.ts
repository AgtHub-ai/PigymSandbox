import Phaser from 'phaser'
import { SandboxAgent } from '@/types/domains/sandbox.domain'
import { SandboxRunStatus } from '@/dicts/sandbox-run-status.dict'
import { SandboxStreamType } from '../config'

export class AgentObject extends Phaser.GameObjects.Sprite {
  public id: string
  private nameTag: Phaser.GameObjects.Text
  private popText: Phaser.GameObjects.Text
  private agentData: SandboxAgent
  private tileWidth: number
  private popTextStr: string
  private physicsBody: Phaser.Physics.Arcade.Body // 存储物理体引用
  constructor(scene: Phaser.Scene, agentData: SandboxAgent, tileWidth: number) {
    super(
      scene,
      agentData.position[0] * tileWidth + tileWidth / 2,
      agentData.position[1] * tileWidth + tileWidth / 2,
      agentData.agent_id,
      agentData.direction
    )

    this.id = agentData.agent_id
    scene.physics.add.existing(this)
    this.physicsBody = this.body as Phaser.Physics.Arcade.Body
    this.physicsBody.setCollideWorldBounds(true).setOffset(0, 0)
    this.agentData = agentData
    this.tileWidth = tileWidth
    this.setDisplaySize(tileWidth, tileWidth).setSize(tileWidth, tileWidth)

    this.createPopText()
    this.createNameTag()
    this.createCharacterAnimation()
    this.setInteractive()
    this.on('pointerover', () => {
      this.popText.visible = true
    })
    this.on('pointerout', () => {
      this.popText.visible = false
    })
    scene.add.existing(this)
  }
  private createNameTag() {
    const { tileWidth, x, y, physicsBody, agentData } = this

    this.nameTag = this.scene.add
      .text(x - 15, y + tileWidth / 2, agentData.name, {
        font: '10px',
        color: '#000000',
        backgroundColor: '#ffffcc',
        padding: { x: 2, y: 2 },
        stroke: 'solid',
      })
      .setDepth(3)
      .setAlpha(0.8)
      .setOrigin(0, 0)
  }
  private createPopText() {
    const { x, y, tileWidth, physicsBody } = this
    this.popText = this.scene.add
      .text(x - 15, y - tileWidth - tileWidth / 2, '', {
        font: '12x',
        color: '#000000',
        backgroundColor: '#ffffcc',
        padding: { x: 2, y: 2 },
        stroke: 'solid',
      })
      .setOrigin(0, 0)
      .setVisible(false)
      .setAlpha(0.8)
      .setVisible(false)
      .setWordWrapWidth(200)
  }
  private createCharacterAnimation() {
    const anims = this.scene.anims
    let frameRate = 8

    const directions = ['up', 'down', 'left', 'right']
    for (const dir of directions) {
      const walkName = `${this.id}-${dir}-walk`
      const prefix = `${dir}-walk.`
      anims.create({
        key: walkName,
        frames: anims.generateFrameNames(this.id, {
          prefix,
          start: 0,
          end: 3,
          zeroPad: 3,
        }),
        frameRate: frameRate,
        repeat: -1,
      })
    }
  }
  finish() {
    this.anims.stop()
  }
  private formatThinkText() {
    // return [thinkData?.action, thinkData?.thought].filter(Boolean).join(':')
    const text = this.agentData.inspect?.display
    if (text) {
      this.popTextStr = text
    }
    return this.popTextStr
  }
  update(agentData: SandboxAgent, sandboxStatus: string, streamType: string) {
    this.agentData = agentData
    const { nameTag, popText, tileWidth } = this

    const newPosition = agentData.position.map(
      (p) => p * tileWidth + tileWidth / 2
    )

    const [x, y] = newPosition

    if (
      sandboxStatus === SandboxRunStatus.Running ||
      streamType === SandboxStreamType.Sse
    ) {
      this.anims.play(`${this.id}-${agentData.direction}-walk`, true)
    }

    // 设置位置
    this.setPosition(x, y)

    // 设置聊天气泡
    popText.visible = false

    const thinkText = this.formatThinkText()
    if (thinkText) {
      popText.visible = true
      popText.setText(thinkText)
    }
    popText.setPosition(
      x - tileWidth / 2 - (popText.width - tileWidth) / 2,
      y - tileWidth - tileWidth / 2 - popText.height / 2 - 2
    )

    // 设置名字位置
    nameTag.setPosition(x - nameTag.width / 2, y + tileWidth / 2 + 2)
  }

  public destroy(fromScene?: boolean) {
    this.nameTag.destroy(fromScene)
    this.popText.destroy(fromScene)
    super.destroy(fromScene)
  }
}
