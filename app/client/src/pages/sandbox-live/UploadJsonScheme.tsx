import { Button, Upload, message } from 'antd'
import { ImportScheme, useSandboxLiveStore } from './store'

import { IconText } from '@/components'
import { LLMConfig } from '@/types/domains/sandbox.domain'
import { UploadProps } from 'antd/lib'
import { resolveJsonFileContent } from '@/utils'

export type UploadJsonSchemeProps = Partial<{}>

export const UploadJsonScheme = ({}: UploadJsonSchemeProps) => {
  const { addAgentFloatForm } = useSandboxLiveStore()
  const handleUpload: UploadProps['customRequest'] = async ({ file }) => {
    try {
      const jsonContent: ImportScheme = (await resolveJsonFileContent(
        file as File
      )) as ImportScheme
      addAgentFloatForm.current.setFormData((d) => {
        d.description = jsonContent.description
        d.memory = jsonContent.memory
        const llm: LLMConfig = {} as LLMConfig
        d.attrs = jsonContent.attrs
        llm.api_key = jsonContent.llm.api_key
        llm.base_url = jsonContent.llm.base_url
        llm.model_name = jsonContent.llm.model_name
        llm.model_kwargs = jsonContent.llm.model_kwargs
        d.llm = llm
      })
    } catch (error) {
      message.error('数据异常，请确定后重试:' + error.message)
    }
  }
  return (
    <Upload.Dragger
      accept=".json"
      showUploadList={false}
      customRequest={handleUpload}
    >
      <div className="flex flex-col gap-3">
        <div>
          <IconText type="primary">上传文件</IconText>
        </div>
        <div className="text-xs ">支持复制上传</div>
      </div>
    </Upload.Dragger>
  )
}
