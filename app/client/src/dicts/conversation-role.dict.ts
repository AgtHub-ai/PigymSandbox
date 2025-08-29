import { createDict } from '@/utils'

export const ConversationRole = createDict({
  User: { label: '用户', value: 'user' },
  Assistant: { label: 'AI助理', value: 'assistant' },
})
