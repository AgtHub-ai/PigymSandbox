import { Button, Form, message } from 'antd'
import { FFIcon, FormRenderer } from '@/components'
import { useBaseForm, useResettable, useRouter } from '@/hooks'

import { serverApi } from '@/api'
import { setToken } from '@/lib/auth'

export type LoginPageProps = Partial<{}>

const LoginPage = ({}: LoginPageProps) => {
  const router = useRouter()
  const { form, formData, setFormData, submit, submitting } = useBaseForm({
    initialValue: {},
    service: async (data) => {
      return serverApi.login(data)
    },
    onSubmit(data) {
      setToken(data.result.data.data)
      message.success('登录成功', 0.5, () => {
        router.push('/')
      })
    },
  })
  return (
    <div>
      <h1 className="text-center text-lg mb-2">登录</h1>
      <FormRenderer
        form={form}
        value={formData}
        onChange={(e) => {
          setFormData(e)
        }}
        items={[
          {
            name: 'account',
            onEnter: (val) => {
              submit()
            },
            props: {
              prefix: <FFIcon type="user-outlined" />,
            },
            comp: 'input',
            rules: [{ required: true, message: '请输入账号' }],
          },
          {
            name: 'password',
            props: {
              prefix: <FFIcon type="lock-outlined" />,
            },
            onEnter: (val) => {
              submit()
            },
            comp: 'password',
            rules: [{ required: true, message: '请输入密码' }],
          },
        ]}
      />
      <Button
        type="primary"
        loading={submitting}
        block
        onClick={() => submit()}
      >
        登录
      </Button>
      <Button
        type="link"
        block
        className="mt-3"
        onClick={() => router.push('/passport/register')}
      >
        注册用户
      </Button>
    </div>
  )
}

export default LoginPage
