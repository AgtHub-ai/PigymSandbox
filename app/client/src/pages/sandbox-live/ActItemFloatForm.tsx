import { FloatForm, IconText } from '@/components'

import { ActItemRuleType } from '@/dicts/act-item-rule-type.dict'
import { CheckLLMButton } from './CheckLLMButton'
import { JsonEditor } from '@/components/JsonEditor'
import { JsonInput } from '@/components/JsonInput'
import { LLMConfig } from '@/types/domains/sandbox.domain'
import { MonacoEditor } from '@/components/MonacoEditor'
import { PositionInput } from './PositionInput'
import { UploadYamlSchema } from '@/components/UploadYamlSchema'
import { saveAsYaml } from '@/utils'
import { useActItemSelectAttrs } from '@/hooks/use-act-item-select-attrs'
import { useSandboxLiveStore } from './store'

export type ActItemFloatFormProps = Partial<{}>
export const downloadImportTemplate = () => {
  const scheme = {
    name: '物品名称',
    description: '物品交互作用描述',
    init_state: {
      attr: 1,
    },
    irtype: ActItemRuleType.Text,
    permitted: ['attr'],
    rules: '物品处理逻辑描述',
    llm: {
      api_key: 'LLM ApiKey',
      base_url: 'LLM Api Url',
      model_name: 'LLM model Name',
      model_kwargs: {
        arg1: 1,
      },
    },
  }
  saveAsYaml(scheme, '交互物品导入模板')
}
export const ActItemFloatForm = ({}: ActItemFloatFormProps) => {
  const {
    actItemFloatFormRef,
    sandbox,
    actItemFloatFormService,
    maxSize,
    handleAddActItemSuccess,
    checkHasObstacle,
    handleDisableGameKeyboard,
  } = useSandboxLiveStore()
  const validatePosition = (rule, value: number[]) => {
    const [bx, by] = value
    if (bx > maxSize.x || by > maxSize.y) {
      return Promise.reject('超出地图范围')
    }

    if (checkHasObstacle(bx, by)) {
      return Promise.reject('该位置有障碍物')
    }

    return Promise.resolve()
  }

  const { run, options, data } = useActItemSelectAttrs(sandbox?.id, {
    manual: true,
  })
  const handleChange = (content) => {
    actItemFloatFormRef.current.setFormData((d) => {
      d.item_name = content.name
      d.description = content.description
      d.init_state = content.init_state
      d.irtype = content.irtype
      d.rules = content.rules
      d.permitted = content.permitted.filter((item) => {
        return data.includes(item)
      })
      const llm: LLMConfig = {} as LLMConfig
      llm.api_key = content.llm.api_key
      llm.base_url = content.llm.base_url
      llm.model_name = content.llm.model_name
      llm.model_kwargs = content.llm.model_kwargs
      d.llm = llm
    })
  }
  return (
    <FloatForm
      ref={actItemFloatFormRef}
      initialValue={{
        region: [0, 0],

        sandbox_id: sandbox?.id,
      }}
      onOpen={(e) => {
        run()
      }}
      formProps={{
        layout: 'vertical',
        scrollToFirstError: true,
      }}
      floatProps={{
        title: '添加交互物品',
        maskClosable: false,
        width: '80%',
      }}
      service={actItemFloatFormService}
      onClose={() => {
        handleDisableGameKeyboard(false)
      }}
      onSuccess={handleAddActItemSuccess}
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
                <UploadYamlSchema onChange={handleChange} />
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
                name: 'item_name',
                comp: 'input',
                rules: [{ required: true }],
                props: {
                  maxLength: 10,
                  placeholder: '请输入交互物品名称',
                  showCount: true,
                },
              },
              {
                label: '可用区域',
                name: 'region',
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

            [
              {
                label: '物品初始属性状态',
                name: 'init_state',
                comp: JsonEditor,

                props: {
                  height: 200,
                },
              },
              {
                label: '物品交互作用描述',
                name: 'description',
                rules: [{ required: true }],
                comp: MonacoEditor,
                props: {
                  height: 200,
                  language: 'markdown',
                },
              },
            ],
            {
              label: '仅修改交互对象的属性',
              name: 'permitted',
              comp: 'select',
              props: {
                mode: 'multiple',
                options: options,
              },
            },
          ],
        },
        {
          group: true,
          name: 'custom',
          groupProps: {
            title: '物品配置',
            contentClassName: '!p-0',
          },
          groupItems: [
            {
              label: '物品运行逻辑类型',
              name: 'irtype',
              comp: 'radio',
              props: {
                options: ActItemRuleType.options,
              },
              rules: [{ required: true }],
            },
            {
              label: '物品处理逻辑描述',
              name: 'rules',
              comp: MonacoEditor,
              rules: [{ required: true }],
              props: {
                height: 200,
                language: 'markdown',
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
                data={() => actItemFloatFormRef.current.getValue().llm}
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
