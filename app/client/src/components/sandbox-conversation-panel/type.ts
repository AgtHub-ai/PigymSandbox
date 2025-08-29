import { SandboxConversation } from '@/lib/sandbox-render-engine/types'
import { SandboxModel } from '@/types/domains/sandbox.domain'

export type SandboxConversationPanelProps = {
  sandbox: SandboxModel
  conversations: SandboxConversation[]
}
