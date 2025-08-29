import { createDict } from '@/utils'

export const SandboxReportStatus = createDict({
  Running: { label: '生成中', value: 'running', color: 'processing' },
  Finished: { label: '已完成', value: 'finished', color: 'success' },
  Failed: { label: '失败', value: 'failed', color: 'error' },
})
