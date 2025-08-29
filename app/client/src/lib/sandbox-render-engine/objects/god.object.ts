import { Types } from 'phaser'

export class GodObject extends Phaser.GameObjects.Rectangle {
  physicsBody: Phaser.Physics.Arcade.Body
  private keys: Types.Input.Keyboard.CursorKeys

  constructor(scene: Phaser.Scene, x: number, y: number, tileWidth: number) {
    super(scene, x, y, tileWidth, tileWidth, 0x236354, 1)
    scene.physics.add.existing(this)
    this.physicsBody = this.body as Phaser.Physics.Arcade.Body
    this.physicsBody.setSize(tileWidth, tileWidth).setCollideWorldBounds(true)
    this.keys = scene.input.keyboard.createCursorKeys()
    scene.add.existing(this)
  }

  control(disableKeyCtrl: boolean) {
    const keys = this.keys
    const speed = 400

    this.physicsBody.setVelocity(0)

    const directions = [
      { key: 'up', axis: 'y', speed: -speed },
      { key: 'down', axis: 'y', speed: speed },
      { key: 'left', axis: 'x', speed: -speed },
      { key: 'right', axis: 'x', speed: speed },
    ]

    if (keys && !disableKeyCtrl) {
      let item = directions.shift()
      while (item) {
        if (keys[item.key].isDown) {
          this.scene.cameras.main.startFollow(this)

          if (item.axis === 'x') {
            this.physicsBody.setVelocityX(item.speed)
          } else {
            this.physicsBody.setVelocityY(item.speed)
          }

          break
        }
        item = directions.shift()
      }
    }
  }
}
