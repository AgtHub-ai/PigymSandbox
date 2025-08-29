import {
  ActItemModel,
  SandboxAgent,
  SandboxModel,
} from '@/types/domains/sandbox.domain'

import { AgentActivityRecord } from '@/lib/sandbox-render-engine/types'

export type SandboxInfoPanelProps = Partial<{
  loading: boolean
  agents: SandboxAgent[]
  addable: boolean
  addDisabled: boolean
  activeAgentId: string
  canDelete: boolean
  canEdit: boolean
  fov: boolean
  sandbox: SandboxModel
  enablePolling: boolean
  activityMap: Record<string, AgentActivityRecord[]>
  onAgentClick: (agent: SandboxAgent) => void
  onAgentView: (agent: SandboxAgent) => void
  onAgentDelete: (agent: SandboxAgent) => void
  onAddAgent: () => void
  conversation: boolean
  actItems: ActItemModel[]
  actItemColorMap: Record<string, string>
  onActItemClick: (actItem: ActItemModel) => void
  onActItemDelete: (actItem: ActItemModel) => void
  onActItemEdit: (actItem: ActItemModel) => void
  onReportTimeClick: (time: string) => void
  isRunning: boolean
}>
