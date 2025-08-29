import { cn } from '@/lib/css'
import { useDataListStore } from './store'

export type DataListToolbarAreaProps = Partial<{}>

export const DataListToolbarArea = ({}: DataListToolbarAreaProps) => {
  const { props } = useDataListStore()
  if (!props.toolbar) {
    return null
  }
  return (
    <div className={cn('flex justify-between  items-center')}>
      {props.toolbar?.left && <div>{props.toolbar?.left}</div>}
      {props.toolbar?.right && <div>{props.toolbar?.right}</div>}
    </div>
  )
}
