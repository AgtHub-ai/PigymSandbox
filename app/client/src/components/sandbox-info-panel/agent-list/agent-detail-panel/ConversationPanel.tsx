import {
  ApiFun,
  ApiPageResult,
  ApiResult,
  PagerResponse,
} from '@/types/domains/base'
import { Button, Empty, Input, Tabs } from 'antd'
import {
  ConversationMessageModel,
  ConversationModel,
  CreateConversationDto,
  GetConversationDetailDto,
  PageQueryConversationDto,
} from '@/types/domains/sandbox.domain'
import { FloatForm, FloatFormApi } from '@/components/float-form'
import { UseBaseFormSubmitData, useRequest, useResettable } from '@/hooks'
import { formatTime, nanoid, parseJson, standardTime } from '@/utils'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'

import { ConversationRole } from '@/dicts/conversation-role.dict'
import { DisplayMarkdown } from '@/components/display-markdown'
import { FFIcon } from '@/components/icon'
import { Loading } from '@/components/loading'
import _ from 'lodash'
import { cn } from '@/lib/css'
import dayjs from 'dayjs'
import { fetchEventSource } from '@microsoft/fetch-event-source'
import { serverApi } from '@/api'
import { serverUrl } from '@/lib/constants'
import { useAgentDetailPanelStore } from './store'

export type ConversationPanelProps = Partial<{}>

export const ConversationPanel = ({}: ConversationPanelProps) => {
  const { activeAgentId, isRunning } = useAgentDetailPanelStore()

  const {
    data: state,
    setData: setState,
    reset: resetState,
  } = useResettable({
    activeConversationId: '',
    newMessage: '',
    sending: false,
  })
  const {
    data: conversationList,
    setData: setConversationList,
    loading,
    run: fetchConversationList,
  } = useRequest<ApiPageResult<ConversationModel>, ConversationModel[]>(
    () => {
      const fn = serverApi.getConversationList as ApiFun<
        PagerResponse<ConversationModel>,
        PageQueryConversationDto
      >
      return fn({
        page_num: 1,
        page_size: 9999,
        character_id: activeAgentId,
      })
    },
    {
      manual: true,
      transform: (res) => res.data.data.data,
      initialLoading: true,
      initialValue: [],
      onSuccess: (res) => {
        if (res.length > 0 && !state.activeConversationId) {
          setState((d) => {
            d.activeConversationId = res[0].id
          })
        }
      },
    }
  )
  useEffect(() => {
    resetState()
    fetchConversationList()
  }, [activeAgentId])
  const floatFormRef = useRef<FloatFormApi>(null)
  const floatFormService = async (data: CreateConversationDto) => {
    const fn = serverApi.createConversation as ApiFun<
      ConversationModel,
      CreateConversationDto
    >
    const res = await fn({
      character_id: activeAgentId,
      ...data,
    })
    return res.data.data
  }
  const handleFloatFormSuccess = (
    res: UseBaseFormSubmitData<ConversationModel, any>
  ) => {
    setConversationList((d) => {
      d.push(res.result)
    })
    if (state.activeConversationId === '') {
      setState((d) => {
        d.activeConversationId = res.result.id
      })
    }
  }

  const {
    data: messageList,
    loading: msgLoading,
    run: getMessages,
    setData: setMessages,
  } = useRequest<ApiResult<ConversationModel>, ConversationMessageModel[]>(
    async (conversationId: string) => {
      const fn = serverApi.getConversionDetail as ApiFun<
        ConversationModel,
        GetConversationDetailDto
      >
      const res = await fn({
        chatconv_id: conversationId,
        with_messages: true,
      })
      return res
    },
    {
      initialValue: [],
      transform: (res) =>
        res.data.data.messages.map((d) => {
          return {
            ...d,
            create_at: standardTime(d.create_at),
          }
        }),
      manual: true,
    }
  )

  useEffect(() => {
    if (state.activeConversationId) {
      getMessages(state.activeConversationId)
    }
  }, [state.activeConversationId])

  const handleTabChange = (key: string) => {
    setState((d) => {
      d.activeConversationId = key
    })
  }

  const tabs = useMemo(() => {
    return _.map(conversationList, (item) => {
      return {
        label: item.chatconv_name,
        key: item.id,
        closeable: true,
      }
    })
  }, [conversationList])

  const abortRef = useRef<AbortController>(null)
  const domRef = useRef<HTMLDivElement>(null)
  const scrollToBottom = () => {
    if (domRef.current) {
      domRef.current.scrollTop = domRef.current.scrollHeight
    }
  }
  useEffect(() => {
    scrollToBottom()
  }, [messageList])
  const handleSendMessage = async (question: string) => {
    const newMessage: ConversationMessageModel = {
      id: nanoid(),
      role: ConversationRole.User,
      content: question,
      create_at: dayjs(),
      done: true,
    }
    setMessages((d) => {
      d.push(newMessage)
    })

    setState((d) => {
      d.newMessage = ''
      d.sending = true
    })

    // try {
    //   const res = await serverApi.sendConversationMessage({
    //     chatconv_id: state.activeConversationId,
    //     query: question,
    //   })
    //   const msg: ConversationMessageModel = {
    //     id: nanoid(),
    //     role: ConversationRole.Assistant,
    //     content: res.data.data.content as string,
    //     create_at: dayjs(),
    //   }
    //   setMessages((d) => {
    //     d.push(msg)
    //   })
    // } catch (error) {
    //   console.log('error', error)
    // } finally {
    //   setState((d) => {
    //     d.sending = false
    //   })
    // }
    const url = `${serverUrl}/character/agent/conv/chat`
    const abort = new AbortController()
    abortRef.current = abort
    await fetchEventSource(url, {
      method: 'POST',
      body: JSON.stringify({
        chatconv_id: state.activeConversationId,
        query: question,
        stream: true,
      }),
      signal: abort.signal,
      openWhenHidden: false,
      headers: {
        'Content-Type': 'application/json',
      },
      onmessage: (e) => {
        const json = parseJson(e.data)
        const serverMessage = parseJson(json) as ConversationMessageModel
        setMessages((d) => {
          const idx = d.findIndex((item) => {
            return item.id === serverMessage.id
          })
          if (idx > -1) {
            d[idx].content += serverMessage.content
            if (serverMessage.done) {
              d[idx].done = true
            }
          } else {
            d.push(serverMessage)
          }
        })

        if (serverMessage.done) {
          setState((d) => {
            d.sending = false
          })
          abortRef.current = null
        }
      },
    })
  }
  const handleStop = () => {
    abortRef.current?.abort()
    setState((d) => {
      d.sending = false
    })
  }

  if (loading) return <Loading />

  return (
    <>
      <FloatForm
        ref={floatFormRef}
        service={floatFormService}
        initialValue={{}}
        onSuccess={handleFloatFormSuccess}
        floatProps={{
          title: '创建对话',
        }}
        items={[
          {
            label: '对话名称',
            name: 'chatconv_name',
            comp: 'input',
            rules: [{ required: true }],
          },
        ]}
      />
      {_.isEmpty(conversationList) ? (
        <Empty description="暂无对话">
          <Button
            type="primary"
            disabled={!isRunning}
            onClick={() => floatFormRef.current?.open()}
          >
            创建对话
          </Button>
        </Empty>
      ) : (
        <div className="w-full h-full flex flex-col relative overflow-hidden">
          <div className="w-full sticky h-[54px] top-0 shrink-0 z-10 bg-white">
            <Tabs
              activeKey={state.activeConversationId}
              onChange={handleTabChange}
              tabPosition="top"
              tabBarExtraContent={
                <Button
                  type="primary"
                  shape="circle"
                  disabled={!isRunning}
                  ghost
                  icon={<FFIcon type="plus-outlined" />}
                  onClick={() => floatFormRef.current?.open()}
                ></Button>
              }
              size="small"
              items={tabs}
            />
          </div>
          {/* 消息盒子 */}
          <div className="w-full  flex-1 flex flex-col relative overflow-hidden">
            {/* 消息列表 */}
            <div
              className="flex flex-col pb-5 flex-1 y-scroll gap-2"
              ref={domRef}
            >
              {messageList.map((item) => {
                const isUser = item.role === ConversationRole.User
                const isAssistant = item.role === ConversationRole.Assistant
                return (
                  <div
                    className={cn('max-w-4/5 w-fit flex flex-col ', {
                      'self-start items-start': isAssistant,
                      'self-end items-end': isUser,
                    })}
                    key={item.id}
                  >
                    <div className="text-xs text-secondary italic mb-1">
                      {formatTime(item.create_at)}
                    </div>
                    <div
                      className={cn('p-2 text-xs rounded-md ', {
                        'bg-slate-100': isAssistant,
                        'bg-green-100': isUser,
                      })}
                    >
                      <DisplayMarkdown
                        content={item.content}
                        components={{
                          p: ({ children }) => {
                            return <p className="leading-4 ">{children}</p>
                          },
                        }}
                      />
                    </div>
                    {item.done === false && (
                      <div className="text-xs text-secondary">正在答复...</div>
                    )}
                  </div>
                )
              })}
              {msgLoading && <Loading />}
            </div>
            {/* 发送框 */}
            <div className="h-fit pt-2 shrink-0 border-t border-light flex gap-2">
              <Input.TextArea
                style={{ height: 120 }}
                placeholder="请输入，按shift+回车发送"
                onChange={(e) => {
                  setState((d) => {
                    d.newMessage = e.target.value
                  })
                }}
                onKeyDown={(e) => {
                  if (e.shiftKey && e.key === 'Enter') {
                    handleSendMessage((e.target as any).value)
                  }
                }}
                value={state.newMessage}
                disabled={!isRunning}
              />
              {state.sending ? (
                <Button
                  type="primary"
                  disabled={!isRunning}
                  danger
                  onClick={handleStop}
                >
                  停止
                </Button>
              ) : (
                <Button
                  type="primary"
                  disabled={!isRunning}
                  onClick={() => handleSendMessage(state.newMessage)}
                >
                  发送
                </Button>
              )}
              {/* <Button
                type="primary"
                disabled={!isRunning}
                loading={state.sending}
                onClick={() => handleSendMessage(state.newMessage)}
              >
                发送
              </Button> */}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
