import { createDict } from '@/utils'

export const SandboxCharacterType = createDict({
  Player: { label: '玩家', value: 'player' },
  Agent: { label: 'AI助理', value: 'agent' },
})
