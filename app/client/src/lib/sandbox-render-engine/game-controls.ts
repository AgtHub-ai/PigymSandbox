import { Game } from 'phaser'
import { SandboxRenderEngine } from './engine'
import { SandboxScene } from './scenes/sandbox.scene'
import { SceneKey } from './config'
import { getRectInfo } from '@/hooks'

export class GameControls {
  constructor(private game: Game) {}
  get gameStore() {
    return SandboxRenderEngine.instance?.store
  }
  get events() {
    return SandboxRenderEngine.instance?.events
  }

  private resizeObserver: ResizeObserver

  changeKeyCtrl(disabled: boolean) {
    this.gameStore.set('disableKeyCtrl', disabled)
  }
  changeZoom(mode: 'decrement' | 'increment') {
    const oldZoom = this.gameStore.get('zoom')
    let zoom = mode === 'increment' ? oldZoom + 0.1 : oldZoom - 0.1
    zoom = mode === 'decrement' ? Math.max(zoom, 0.5) : Math.min(zoom, 1.5)
    zoom = parseFloat(zoom.toFixed(1))
    // const { width, height } = getRectInfo(this.game.scale.parent)
    // this.game.scale.resize(width / zoom, height / zoom)
    const sandboxScene = this.getSandboxScene()
    sandboxScene.cameras.main.setZoom(zoom)
    this.gameStore.set('zoom', zoom)
    this.events.emit('zoom-change', zoom)
  }
  autoResize() {
    const resizeObserver = new ResizeObserver(() => {
      const { width, height } = getRectInfo(this.game.scale.parent)
      console.log('auto resize')
      // const zoom = this.gameStore.get('zoom')
      this.game.scale.setGameSize(width, height)
    })
    resizeObserver.observe(this.game.scale.parent)
    this.resizeObserver = resizeObserver
  }
  destroy() {
    this.resizeObserver?.unobserve(this.game?.scale?.parent)
    this.resizeObserver?.disconnect()
  }

  private getSandboxScene() {
    const sandboxScene = this.game.scene.getScene(
      SceneKey.Sandbox
    ) as SandboxScene
    return sandboxScene
  }
  centerPosition(x: number, y: number, agentId?: string) {
    const tileWidth = this.gameStore.get(
      'sandbox.state.assets.config.tileWidth'
    )
    const sandboxIsActive = this.game.scene.isActive(SceneKey.Sandbox)

    if (sandboxIsActive) {
      const sandboxScene = this.getSandboxScene()
      const camera = sandboxScene.cameras.main
      camera.stopFollow()

      x = x * tileWidth
      y = y * tileWidth

      camera.centerOn(x, y)
      if (agentId) {
        const agent = sandboxScene.agents[agentId]
        camera.startFollow(agent)
      }
    }
  }

  centerAgent(agentId: string) {
    const agents = this.gameStore.get('runState.characters.agents')
    const agent = Object?.values(agents)?.find(
      (agent) => agent.agent_id === agentId
    )
    if (agent) {
      this.centerPosition(agent.position[0], agent.position[1], agentId)
    } else {
      console.warn('未找到助理', agentId)
    }
  }
}
