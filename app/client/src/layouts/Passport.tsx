import { FullscreenContent } from '@/components'
import { Outlet } from 'react-router'

export type PassportLayoutProps = Partial<{}>

export const PassportLayout = ({}: PassportLayoutProps) => {
  return (
    <FullscreenContent contentClassName="w-[500px]" className="">
      <Outlet />
    </FullscreenContent>
  )
}
