export type FloatWidgetApi<T extends any = any> = {
  open: (data?: T) => void
  close: () => void
}
