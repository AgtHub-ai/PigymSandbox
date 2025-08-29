import { useSandboxStore, useSandboxUtils } from '@/store/sandbox.store'

import { Avatar } from 'antd'
import { SandboxMessageItem } from '@/lib/sandbox-render-engine/types'
import { formatTime } from '@/utils'
import { useMemo } from 'react'
import { useSandboxConversationPanelStore } from './store'

export type MessageItemProps = Partial<{
  message: SandboxMessageItem
}>

export const MessageItem = ({ message }: MessageItemProps) => {
  const { formatAgentAvatar } = useSandboxUtils()
  const { findAgent } = useSandboxConversationPanelStore()
  const agent = useMemo(() => {
    return findAgent(message.agentId)
  }, [message, findAgent])

  return (
    <div className="flex text-xs gap-2 w-full">
      <Avatar
        src={formatAgentAvatar(agent?.sprite_id)}
        shape="circle"
        className="shrink-0"
        size={20}
      />
      <div className="text-xs flex-1  flex gap-2 flex-col ">
        <div className="flex gap-2">
          <div>{agent?.name}</div>
          <div className="italic text-secondary">
            {formatTime(message.time)}
          </div>
        </div>
        <div className=" text-xs p-2 rounded-md bg-slate-100">
          {message.content}
        </div>
      </div>
    </div>
  )
}
