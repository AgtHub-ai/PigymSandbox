import { FloatForm, IconText } from '@/components'

import { CheckLLMButton } from './CheckLLMButton'
import { JsonEditor } from '@/components/JsonEditor'
import { LLMConfig } from '@/types/domains/sandbox.domain'
import { MonacoEditor } from '@/components/MonacoEditor'
import { PositionInput } from './PositionInput'
import { SpriteSelector } from './SpriteSelector'
import { UploadYamlSchema } from '@/components/UploadYamlSchema'
import { saveAsYaml } from '@/utils'
import { useSandboxLiveStore } from './store'

export type AgentFloatFormProps = Partial<{}>
export const downloadImportTemplate = () => {
  const scheme = {
    name: '智能体名称',
    description: '智能体描述',
    memory: '记忆',
    attrs: {
      attr: 1,
    },
    llm: {
      api_key: 'LLM ApiKey',
      base_url: 'LLM Api Url',
      model_name: 'LLM model Name',
      model_kwargs: {
        arg1: 1,
      },
    },
  }
  saveAsYaml(scheme, '智能体导入模板')
}

export const AgentFloatForm = ({}: AgentFloatFormProps) => {
  const {
    addAgentService,
    sandbox,

    addAgentFloatForm,

    handleAddAgentSuccess,

    maxSize,

    handleDisableGameKeyboard,
    checkHasObstacle,
    agents,
  } = useSandboxLiveStore()

  const handleAddAgentClose = () => {
    handleDisableGameKeyboard(false)
  }
  const validatePosition = (rule, value: number[]) => {
    const [bx, by] = value
    if (bx > maxSize.x || by > maxSize.y) {
      return Promise.reject('超出地图范围')
    }
    const hasAgent = agents.some((agent) => {
      const [ax, ay] = agent.position

      return ax === bx && ay === by
    })
    if (hasAgent) {
      return Promise.reject('该位置已有助理')
    }

    if (checkHasObstacle(bx, by)) {
      return Promise.reject('该位置有障碍物')
    }

    return Promise.resolve()
  }

  return (
    <FloatForm
      ref={addAgentFloatForm}
      initialValue={{
        pos: [0, 0],
        character_name: '',
        sprite_id: '',
        sandbox_id: sandbox?.id,
      }}
      formProps={{
        layout: 'vertical',
        scrollToFirstError: true,
      }}
      floatProps={{
        title: '添加智能体',
        maskClosable: false,
        width: '80%',
      }}
      service={addAgentService}
      onClose={handleAddAgentClose}
      onSuccess={handleAddAgentSuccess}
      items={[
        {
          name: 'import',
          static: true,
          display(value, formValue, item) {
            return (
              <div className="text-xs">
                <div className="text-secondary">
                  以下信息可以导入
                  <IconText type="primary" onClick={downloadImportTemplate}>
                    下载模板
                  </IconText>
                </div>
                <UploadYamlSchema
                  onChange={(content) => {
                    addAgentFloatForm.current.setFormData((d) => {
                      d.description = content.description
                      d.memory = content.memory
                      d.character_name = content.name
                      const llm: LLMConfig = {} as LLMConfig
                      d.attrs = content.attrs
                      llm.api_key = content.llm.api_key
                      llm.base_url = content.llm.base_url
                      llm.model_name = content.llm.model_name
                      llm.model_kwargs = content.llm.model_kwargs
                      d.llm = llm
                    })
                  }}
                />
              </div>
            )
          },
        },
        {
          group: true,
          name: 'base',
          groupProps: {
            title: '基础信息',
            contentClassName: '!p-0',
          },
          groupItems: [
            [
              {
                label: '名称',
                name: 'character_name',
                comp: 'input',
                rules: [{ required: true }],
                props: {
                  maxLength: 10,
                  placeholder: '请输入助理名称',
                  showCount: true,
                },
              },
              {
                label: '起始位置',
                name: 'pos',
                comp: PositionInput,
                rules: [
                  { required: true },
                  {
                    validator: validatePosition,
                  },
                ],
                props: {
                  maxX: maxSize.x,
                  maxY: maxSize.y,
                },
              },
            ],
            {
              label: '选择头像',
              name: 'sprite_id',
              comp: SpriteSelector,
              rules: [{ required: true }],
            },
          ],
        },

        {
          group: true,
          name: 'custom',
          groupProps: {
            title: '角色配置',
            contentClassName: '!p-0',
          },
          groupItems: [
            [
              {
                label: '角色描述',
                name: 'description',
                comp: MonacoEditor,
                rules: [{ required: true }],
                props: {
                  height: 200,
                  language: 'markdown',
                },
              },
              // {
              //   label: '记忆',
              //   name: 'memory',
              //   rules: [{ required: true }],
              //   comp: MonacoEditor,
              //   props: {
              //     height: 200,
              //     language: 'markdown',
              //   },
              // },
            ],
            {
              label: '角色属性',
              name: 'attrs',
              comp: JsonEditor,

              props: {
                height: 200,
              },
            },
          ],
        },
        {
          group: true,
          name: 'llm',
          groupProps: {
            title: '大模型配置',
            contentClassName: '!p-0',
            headerExtra: (
              <CheckLLMButton
                data={() => addAgentFloatForm.current.getValue().llm}
              />
            ),
          },
          groupItems: [
            [
              {
                label: 'ApiKey',
                name: 'llm.api_key',
                comp: 'input',
              },
              {
                label: 'BaseUrl',
                name: 'llm.base_url',
                comp: 'input',
              },
              {
                label: '模型名称',
                name: 'llm.model_name',
                comp: 'input',
              },
            ],
            {
              label: '模型参数',
              name: 'llm.model_kwargs',
              // comp: 'textarea',
              comp: JsonEditor,
              props: {
                height: 200,
              },
            },
          ],
        },
      ]}
    />
  )
}
