import { GameEvents, SceneKey } from '../config'

import { SandboxRenderEngine } from '../engine'
import { Scene } from 'phaser'
import _ from 'lodash'
import { jsonToBlobUrl } from '@/utils'
import { loadCharacterMaterials } from '../scene.utils'

export class PreloadScene extends Scene {
  constructor() {
    super(SceneKey.Preload)
  }
  preload() {}
  async create() {
    const engine = SandboxRenderEngine.instance
    const store = engine?.store
    if (!store) {
      return
    }
    const sandbox = store.get('sandbox')

    const { width, height } = this.game.canvas
    const centerX = width / 2
    const centerY = height / 2
    const text = this.add.text(centerX, centerY, '加载数据中...', {
      font: '24px 黑体',
      color: '#fff',
      // backgroundColor: '#ffffcc',
      padding: { x: 20, y: 4 },
      align: 'left',
    })
    text.setOrigin(0.5)
    this.load.once('complete', async () => {
      text.setText('数据加载完成,即将进入游戏...')
      engine.emit(GameEvents.MaterialLoaded)
      this.scene.start(SceneKey.Sandbox)
    })

    text.setText('正在加载游戏数据...')
    const { url, materials } = sandbox.state.assets
    this.load.setBaseURL(url)
    const jsonURL = jsonToBlobUrl(materials)

    this.load.pack('core', jsonURL)

    // 加载助理的素材
    const agents = sandbox.state.state.characters.agents
    for (const [agent_id, agent] of Object.entries(agents)) {
      loadCharacterMaterials(this, agent)
    }

    this.load.start()
  }
}
