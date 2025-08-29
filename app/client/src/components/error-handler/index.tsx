import { Alert, Avatar, Button, Result } from 'antd'
import { useFloat, useRouter } from '@/hooks'
import { useNavigate, useRouteError } from 'react-router'

import { BaseFloat } from '../base-float'
import { FFIcon } from '../icon'
import { IconText } from '../icon-text'
import { cn } from '@/lib/css'
import { isDevServer } from '@/lib/constants'
import styles from './style.module.scss'

export const ErrorHandler = () => {
  const error = useRouteError() as any
  const router = useRouter()
  const { floatData, open, close } = useFloat({})

  const handleRefresh = () => {
    window.location.reload()
  }
  const back = () => {
    router.back()
  }
  const goHome = () => {
    router.push('/')
  }
  const btns = (
    <div className="inline-flex gap-2">
      <Button
        onClick={handleRefresh}
        type="primary"
        icon={<FFIcon type="sync-outlined" />}
      >
        刷新
      </Button>
    </div>
  )
  // if (error.status === 404) {
  //   return (
  //     <Result title="页面不存在哦" icon={<FFIcon type="close-outlined" />} extra={<>{btns}</>} />
  //   )
  // }
  const errorInstance = error.error ? error.error : error
  const errorDom = (
    <div className={cn(styles.error, 'w-full')}>
      <pre className={styles.errorTitle}>{errorInstance.message}</pre>
      <pre className={styles.errorMessage}>{errorInstance.stack}</pre>
    </div>
  )

  const showError = isDevServer
  const extra = (
    <div
      className={cn('flex gap-3', {
        'flex-col items-center': showError,
      })}
    >
      {showError ? errorDom : btns}
      <Button
        type="primary"
        ghost
        onClick={back}
        icon={<FFIcon type="left-circle-outlined" />}
      >
        返回上一页
      </Button>
    </div>
  )
  const notFound = (
    <>
      <h1 className="text-lg font-medium text-default">404</h1>
      <p className="text-md mb-10 mt-4 text-secondary">页面不存在</p>
    </>
  )

  const defaultError = (
    <>
      <h1 className="text-lg font-medium text-default ">检测到版本更新</h1>
      <p className="text-md mb-10 mt-4 text-secondary">点击更新</p>
    </>
  )
  return (
    <div className="w-full h-full relative bg-white  flex justify-center items-center rounded-2xl">
      <div className="absolute top-5 right-5">
        <IconText
          onClick={open}
          iconType="eye-outlined"
          className="text-xs text-secondary"
        >
          查看错误信息
        </IconText>
      </div>
      <BaseFloat
        visible={floatData.visible}
        hasFooter={false}
        title="错误信息"
        width="80%"
        onClose={close}
      >
        {errorDom}
      </BaseFloat>
      {/* <Result title="报错了哟~小宝贝" status="info" extra={extra} /> */}
      <div className="w-full flex flex-col justify-center items-center">
        {error.status === 404 ? notFound : defaultError}
        {extra}
      </div>
    </div>
  )
}
