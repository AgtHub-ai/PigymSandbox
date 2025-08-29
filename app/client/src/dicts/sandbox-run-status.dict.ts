import { createDict } from '@/utils'

export const SandboxRunStatus = createDict({
  Paused: { label: '暂停', value: 'paused', color: 'error' },
  Pending: { label: '待运行', value: 'pending', color: 'processing' },
  Running: { label: '运行中', value: 'running', color: 'success' },
})
