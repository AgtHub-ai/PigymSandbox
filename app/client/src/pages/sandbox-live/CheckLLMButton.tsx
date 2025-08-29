import { Button, Tag, Tooltip } from 'antd'
import { LLMConfig, LLMTestModel } from '@/types/domains/sandbox.domain'

import { ApiResult } from '@/types/domains/base'
import { ButtonProps } from 'antd/lib'
import { FFIcon } from '@/components'
import { maybeFun } from '@/utils'
import { serverApi } from '@/api'
import { useRequest } from '@/hooks'

export type CheckLLMButtonProps = Partial<{
  data: LLMConfig | (() => LLMConfig)
  buttonProps: ButtonProps
}>

export const CheckLLMButton = ({ buttonProps, data }: CheckLLMButtonProps) => {
  const {
    loading: testing,
    data: llmTestResult,
    setData: setLlmTestResult,
    run: llmTest,
  } = useRequest<ApiResult<LLMTestModel>, LLMTestModel>(
    () => {
      const payload = maybeFun(data)
      return serverApi.testLLM(payload)
    },
    {
      manual: true,
      transform: (res) => res.data.data,
    }
  )

  const handleTestLLM = async () => {
    setLlmTestResult(null)
    await llmTest()
  }

  return (
    <div className="flex  gap-2 items-center">
      {llmTestResult && (
        <>
          {llmTestResult.status ? (
            <Tag color="success" icon={<FFIcon type="check-outlined" />}>
              成功
            </Tag>
          ) : (
            <div className="flex gap-1 items-center">
              <Tag color="error" icon={<FFIcon type="close-outlined" />}>
                失败
              </Tag>
              <Tooltip title={llmTestResult.error}>
                <FFIcon className="text-error" type="info-circle-outlined" />
              </Tooltip>
            </div>
          )}
        </>
      )}
      <Button
        loading={testing}
        onClick={handleTestLLM}
        type="primary"
        {...buttonProps}
      >
        测试大模型
      </Button>
    </div>
  )
}
