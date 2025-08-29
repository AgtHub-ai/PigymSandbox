import { Button, Form, Input, message } from 'antd'
import { FFIcon, IconText } from '@/components'
import { mobilePhonePattern, pwdPattern, usernamePattern } from '@/lib/patterns'
import { transforms, useBaseForm, useRouter } from '@/hooks'

import _ from 'lodash'
import { serverApi } from '@/api'
import { useAppConfigStore } from '@/store/app-config.store'
import { useTranslation } from 'react-i18next'

const Register = () => {
  const { t } = useTranslation()

  const router = useRouter()
  const { form, formData, setFormData, submit, submitting } = useBaseForm({
    initialValue: {
      username: '',
      password: '',
      phone: '',
      email: '',
      confirmPassword: '',
      realName: '',
    },
    // @ts-ignore
    service: (data) => serverApi.register(_.omit(data, 'confirmPassword')),
    requestOptions: {
      transform: transforms.getData,
      onSuccess() {
        message.success(t('pages.register.success'), 0.5, () => {
          toLogin()
        })
      },
    },
  })
  const toLogin = () => router.push('/passport/login')

  return (
    <Form
      form={form}
      colon={false}
      labelCol={{ span: 6 }}
      wrapperCol={{ span: 16 }}
    >
      <h1 className="mb-5 text-2xl text-center">{t('pages.register.title')}</h1>
      <Form.Item
        label={t('users.fields.username.label')}
        name="username"
        rules={[
          {
            required: true,
            message: t('users.fields.username.valid.required'),
          },
          {
            type: 'string',
            min: 5,
            max: 30,
            message: t('users.fields.username.valid.length'),
          },
          {
            type: 'string',
            pattern: usernamePattern,
            message: t('users.fields.username.valid.format'),
          },
        ]}
      >
        <Input
          value={formData.username}
          onChange={(e) => {
            setFormData((draft) => {
              draft.username = e.target.value
            })
          }}
          prefix={<FFIcon type="user-outlined" />}
          maxLength={30}
          placeholder={t('users.fields.username.placeholder')}
        />
      </Form.Item>
      <Form.Item
        label={t('users.fields.password.label')}
        name="password"
        rules={[
          {
            required: true,
            message: t('users.fields.password.valid.required'),
          },
          {
            type: 'string',
            min: 6,
            max: 30,
            message: t('users.fields.password.valid.length'),
          },
          {
            type: 'string',
            pattern: pwdPattern,
            message: t('users.fields.password.valid.format'),
          },
        ]}
      >
        <Input.Password
          prefix={<FFIcon type="lock-outlined" />}
          value={formData.password}
          onChange={(e) => {
            setFormData((draft) => {
              draft.password = e.target.value
            })
          }}
          maxLength={30}
          placeholder={t('users.fields.password.placeholder')}
        />
      </Form.Item>
      <Form.Item
        label={t('users.fields.confirmPassword.label')}
        name="confirmPassword"
        rules={[
          {
            required: true,
            message: t('users.fields.confirmPassword.valid.required'),
          },
          {
            validator: (rule, value) => {
              if (value !== formData.password) {
                return Promise.reject(
                  t('users.fields.confirmPassword.valid.notEqual')
                )
              }
              return Promise.resolve()
            },
          },
        ]}
      >
        <Input.Password
          onChange={(e) => {
            setFormData((draft) => {
              draft.confirmPassword = e.target.value
            })
          }}
          prefix={<FFIcon type="lock-outlined" />}
          value={formData.confirmPassword}
          placeholder={t('users.fields.confirmPassword.placeholder')}
        />
      </Form.Item>
      <Form.Item
        label={t('users.fields.realName.label')}
        name="realName"
        rules={[{ required: true }]}
      >
        <Input
          value={formData.realName}
          placeholder={t('users.fields.realName.placeholder')}
          onChange={(e) => {
            setFormData((draft) => {
              draft.realName = e.target.value
            })
          }}
          maxLength={10}
          prefix={<FFIcon type="user-outlined" />}
        />
      </Form.Item>
      <Form.Item
        label={t('users.fields.phone.label')}
        name="phone"
        rules={[
          {
            type: 'string',
            pattern: mobilePhonePattern,
            message: t('users.fields.phone.valid.format'),
          },
        ]}
      >
        <Input
          onChange={(e) => {
            setFormData((draft) => {
              draft.phone = e.target.value
            })
          }}
          value={formData.phone}
          placeholder={t('users.fields.phone.placeholder')}
          prefix={<FFIcon type="mobile-outlined" />}
        />
      </Form.Item>
      <Form.Item
        label={t('users.fields.email.label')}
        name="email"
        rules={[
          { type: 'email', message: t('users.fields.email.valid.format') },
        ]}
      >
        <Input
          prefix={<FFIcon type="mail-outlined" />}
          placeholder={t('users.fields.email.placeholder')}
          onChange={(e) => {
            setFormData((draft) => {
              draft.email = e.target.value
            })
          }}
          value={formData.email}
        />
      </Form.Item>
      <Form.Item wrapperCol={{ offset: 6, span: 16 }}>
        <Button loading={submitting} block type="primary" onClick={submit}>
          {t('pages.register.submit')}
        </Button>
      </Form.Item>
      <Form.Item wrapperCol={{ offset: 6, span: 16 }}>
        <IconText
          type="primary"
          style={{
            textDecoration: 'underline',
          }}
          onClick={toLogin}
        >
          {t('pages.register.login')}
        </IconText>
      </Form.Item>
    </Form>
  )
}

export default Register
