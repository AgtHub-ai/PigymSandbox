import { createDict } from '@/utils'

export const ApiMethod = createDict({
  Get: { label: 'GET', value: 'get', color: 'processing' },
  Post: { label: 'POST', value: 'post', color: 'warning' },
  Delete: { label: 'DELETE', value: 'delete', color: 'error' },
  Put: { label: 'PUT', value: 'put', color: 'success' },
  Patch: { label: 'PATCH', value: 'patch', color: 'cyan' },
})
