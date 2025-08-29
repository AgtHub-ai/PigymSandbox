import {
  CharacterSpriteMaterialModel,
  SandboxModel,
} from '@/types/domains/sandbox.domain'
import { Events, Game, Scale } from 'phaser'
import { GameEvents, SandboxStreamType } from './config'

import { GameControls } from './game-controls'
import { GameStore } from './store'
import { PreloadScene } from './scenes/preload.scene'
import { SandboxRunStatus } from '@/dicts/sandbox-run-status.dict'
import { SandboxScene } from './scenes/sandbox.scene'
import { SandboxStream } from './stream'
import { UIScene } from './scenes/ui.scene'
import { getRectInfo } from '@/hooks'
import { socketUrl } from '../constants'

export class SandboxRenderEngine {
  static instance: SandboxRenderEngine = null
  private container: HTMLDivElement

  events: Events.EventEmitter
  stream: SandboxStream
  store: GameStore
  private game: Game
  control: GameControls
  streamType: SandboxStreamType
  startGame() {
    const { width, height } = getRectInfo(this.container)
    const zoom = this.store.get('zoom')
    const game = new Game({
      type: Phaser.AUTO,
      width: width / zoom,
      height: height / zoom,
      backgroundColor: '#000000',
      parent: this.container,
      pixelArt: true,
      scene: [PreloadScene, SandboxScene, UIScene],

      physics: {
        default: 'arcade',
        arcade: {
          gravity: { y: 0, x: 0 },
          // debug: true,
        },
      },
      mode: Scale.FIT,
      scale: {
        zoom,
        // autoRound: true,
        // autoCenter: Scale.CENTER_BOTH,
      },
    })

    return game
  }
  static create(
    dom: HTMLDivElement,
    data: SandboxModel,
    characterSpriteMaterials: CharacterSpriteMaterialModel[],
    streamType: SandboxStreamType
  ) {
    if (!SandboxRenderEngine.instance) {
      SandboxRenderEngine.instance = new SandboxRenderEngine()
    }
    SandboxRenderEngine.instance.start(
      dom,
      data,
      characterSpriteMaterials,
      streamType
    )
    return SandboxRenderEngine.instance
  }
  start(
    dom: HTMLDivElement,
    data: SandboxModel,
    characterSpriteMaterials: CharacterSpriteMaterialModel[],
    streamType: SandboxStreamType
  ) {
    this.container = dom

    this.events = new Events.EventEmitter()
    this.store = new GameStore(data, characterSpriteMaterials, streamType)
    this.game = this.startGame()
    this.control = new GameControls(this.game)
    this.control.autoResize()
    this.stream = new SandboxStream(streamType)
    this.streamType = streamType
    this.events.on(GameEvents.Initialized, () => {
      const status = this.store.get('sandboxStatus')
      if (
        SandboxRunStatus.isRunning(status) &&
        streamType === SandboxStreamType.Ws
      ) {
        this.stream.connectSocket()
      } else if (streamType === SandboxStreamType.Sse) {
        console.log('链接sse')
        this.stream.connectSSE()
      }
    })
  }
  run() {
    this.store.set('sandboxStatus', SandboxRunStatus.Running)
    this.events.emit(GameEvents.Play)
    this.stream.connect()
  }
  pause() {
    this.store.set('sandboxStatus', SandboxRunStatus.Paused)
    this.events.emit(GameEvents.Stop)
    this.stream.disconnect()
  }

  destroy() {
    this.game.destroy(true)
    this.events.emit(GameEvents.Destroyed)
    this.control.destroy()
    this.events.removeAllListeners()
    this.game = null
    this.store = null
    this.events = null
    this.stream.disconnect()
    SandboxRenderEngine.instance = null
  }
  emit(event: GameEvents, data?: any) {
    this.events.emit(event, {
      type: event,
      data: data,
    })
  }
  on(event: GameEvents, handler: (data: any) => void) {
    this.events.on(event, handler)
    return this
  }
}
