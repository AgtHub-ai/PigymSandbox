import {
  CharacterSpriteMaterialModel,
  SandboxAgent,
} from '@/types/domains/sandbox.domain'

import { SandboxRenderEngine } from './engine'

export const loadCharacterMaterials = (
  scene: Phaser.Scene,
  character: SandboxAgent,
  materials?: CharacterSpriteMaterialModel[]
) => {
  const engine = SandboxRenderEngine.instance
  const store = engine.store
  const characterSpriteMaterials =
    store.get('characterSpriteMaterials') || materials
  const sprite = characterSpriteMaterials.find(
    (material) => material.id === character.sprite_id
  )
  scene.load.atlas(
    character.agent_id,
    sprite.base_url + sprite.texture_key,
    sprite.base_url + sprite.sprite_json_key
  )
}
