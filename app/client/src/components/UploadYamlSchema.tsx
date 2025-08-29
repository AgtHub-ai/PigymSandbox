import { Button, Upload, message } from 'antd'
import { readFileText, resolveJsonFileContent } from '@/utils'

import { IconText } from '@/components'
import { LLMConfig } from '@/types/domains/sandbox.domain'
import { UploadProps } from 'antd/lib'
import yaml from 'js-yaml'

export type UploadYamlSchemaProps = Partial<{
  onChange?: (value: any) => void
}>

export const UploadYamlSchema = ({ onChange }: UploadYamlSchemaProps) => {
  const handleUpload: UploadProps['customRequest'] = async ({ file }) => {
    try {
      const content = await readFileText(file as File)
      const res = yaml.load(content as string)
      onChange?.(res)
    } catch (error) {
      message.error('数据异常，请确定后重试:' + error.message)
    }
  }
  return (
    <Upload.Dragger
      accept=".yaml,.yml"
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
