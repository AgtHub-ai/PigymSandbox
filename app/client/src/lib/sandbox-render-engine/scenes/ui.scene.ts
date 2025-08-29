import { GameEvents, SandboxStreamType, SceneKey } from '../config'

import { Dayjs } from 'dayjs'
import { SandboxRenderEngine } from '../engine'
import { SandboxRunStatus } from '@/dicts/sandbox-run-status.dict'
import { SetInItialStateEvent } from '../types'
import { formatTime } from '@/utils'

const textAttrs = {
  font: '14px',
  color: '#000000',
  backgroundColor: '#ffffff',
  padding: { x: 20, y: 4 },
  align: 'left',
}
export class UIScene extends Phaser.Scene {
  private zoomControls: Phaser.GameObjects.Text[] = null
  private timeText: Phaser.GameObjects.Text = null
  private scaleCtrlWrap: Phaser.GameObjects.Container = null
  private uiContainer: Phaser.GameObjects.Container = null
  private zoomText: Phaser.GameObjects.Text
  private timer: any
  private uiCamera: Phaser.Cameras.Scene2D.Camera = null
  constructor() {
    super({ key: SceneKey.UIScene })
  }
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
  get disableKeyCtrl() {
    return this.gameStore.get('disableKeyCtrl')
  }
  private refreshUI() {
    const time = this.gameStore.get('beganAt')
    const str = formatTime(time, 'YYYY-MM-DD HH:mm:ss')
    this.timeText.setText(str)
    this.uiContainer.setPosition(16, 16)
    this.scaleCtrlWrap.setPosition(this.timeText.width + 16, 0)
    this.zoomText.setText(`${this.zoom}`)

    // this.setupZoomControls()
  }
  // 设置缩放控制事件
  private setupZoomControls() {
    const decrement = this.zoomControls[0]
    const increment = this.zoomControls[1]

    if (decrement && increment) {
      // 清除之前的事件监听器
      decrement.removeAllListeners()
      increment.removeAllListeners()

      // 使用事件委托和正确的坐标系统
      decrement.setInteractive({ cursor: 'pointer' })
      increment.setInteractive({ cursor: 'pointer' })
      // this.input.enableDebug(decrement, 0xee3)
      // this.input.enableDebug(increment, 0xe34)
      decrement.on('pointerdown', () => {
        this.engine.control.changeZoom('decrement')
      })

      increment.on('pointerdown', () => {
        this.engine.control.changeZoom('increment')
      })
    }
  }
  private createScaleCtrl() {
    const scaleCtrlWrap = this.add.container()

    scaleCtrlWrap
      .setPosition(this.timeText.width + 16, 0)
      .setDepth(30)
      .setAlpha(0.8)
    const decrement = this.add.text(0, 0, '-', {
      padding: { x: 10, y: 4 },
      ...textAttrs,
    })
    // scaleCtrlWrap.setScrollFactor(0, 0, true)
    scaleCtrlWrap.add(decrement)

    const zoomText = this.add.text(decrement.width, 0, `${this.zoom}`, {
      fixedWidth: 50,
      padding: { x: 10, y: 4 },
      ...textAttrs,
    })

    scaleCtrlWrap.add(zoomText)

    const increment = this.add.text(zoomText.width + decrement.width, 0, '+', {
      fixedWidth: 50,
      padding: { x: 10, y: 4 },
      ...textAttrs,
    })

    scaleCtrlWrap.add(increment)
    this.uiContainer.add(scaleCtrlWrap)
    // container.add(scaleCtrlWrap)
    this.zoomText = zoomText
    this.scaleCtrlWrap = scaleCtrlWrap

    this.zoomControls = [decrement, increment]
  }

  listenEvents() {
    this.engine.on(GameEvents.Destroyed, (data) => {
      this.stopTick()
    })
    this.engine.on(GameEvents.ReplayFinish, (data: any) => {
      this.stopTick()
    })
    this.engine.on(GameEvents.WsFinish, (data: any) => {
      this.stopTick()
    })
    this.engine.on(GameEvents.Stop, (data: any) => {
      this.stopTick()
    })
    this.engine.on(GameEvents.Play, (data: any) => {
      this.startTick()
    })
    this.engine.on(GameEvents.SetInitialState, (data: SetInItialStateEvent) => {
      this.startTick()
    })
  }
  create() {
    this.listenEvents()
    const container = this.add.container()
    container.setPosition(16, 16)
    container.setScrollFactor(0, 0, true)

    const time = this.gameStore.get('beganAt')
    this.scale.on('resize', (e) => {
      this.refreshUI()
    })
    const str = formatTime(time, 'YYYY-MM-DD HH:mm:ss')

    const timeText = this.add
      .text(0, 0, str, {
        ...textAttrs,
        wordWrap: { width: 1200 / this.zoom, useAdvancedWrap: true },
      })
      .setOrigin(0, 0)
      .setDepth(10)
      .setAlpha(0.8)
    this.timeText = timeText
    container.add(timeText)
    this.uiContainer = container

    // 缩放
    this.createScaleCtrl()

    // 使用事件委托处理缩放控制
    this.setupZoomControls()
    this.startTick()
  }
  private stopTick() {
    clearInterval(this.timer)
    this.timer = null
  }
  private startTick() {
    const sandboxStatus = this.gameStore.get('sandboxStatus')
    const replaySpeed = this.gameStore.get('replaySpeed')
    const duration = 1000 / replaySpeed
    this.stopTick()
    this.timer = setInterval(() => {
      if (
        SandboxRunStatus.isRunning(sandboxStatus) ||
        this.engine.streamType === SandboxStreamType.Sse
      ) {
        const now = this.gameStore.get('beganAt') as Dayjs
        const newTime = now.add(1, 'seconds')
        this.gameStore.set('beganAt', newTime)
        this.engine.emit(GameEvents.Tick, newTime)
      }
    }, duration)
  }
  update() {
    this.refreshUI()
  }
}
