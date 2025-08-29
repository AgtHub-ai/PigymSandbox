import { AntdOnChangeEvent, FormItemSchema, Fun, WidgetKey } from './interface'
import {
  Checkbox,
  DatePicker,
  Input,
  InputNumber,
  InputProps,
  Radio,
  RadioGroupProps,
  Select,
} from 'antd'
import { ComponentType, FC, ReactNode } from 'react'

import { CustomCheckbox } from '../custom-checkbox'
import { CustomRadio } from '../custom-radio'
import { CustomRangePicker } from '../custom-range-picker'

export interface Widget {
  key: WidgetKey

  component?: ComponentType<any>
  transform?: Fun
}
export const inputWidget = {
  key: 'input',
  component: Input,
  transform: (e: AntdOnChangeEvent<InputProps>) => {
    return e.target.value.trim()
  },
}

export const pwdWidget = {
  key: 'password',
  component: Input.Password,
  transform: (e: AntdOnChangeEvent<InputProps>) => e.target.value.trim(),
}

export const textareaWidget = {
  key: 'textarea',
  component: Input.TextArea,
  transform: (e: AntdOnChangeEvent<InputProps>) => e.target.value.trim(),
}

export const rangeWidget: Widget = {
  key: 'range',
  component: CustomRangePicker,
}

export const selectWidget: Widget = {
  key: 'select',
  component: Select,
}

export const checkboxGroupWidget = {
  key: 'checkbox-group',
  component: Checkbox.Group,
}

export const checkboxWidget = {
  key: 'checkbox',
  component: CustomCheckbox,
}

export const radioWidget = {
  key: 'radio',
  component: CustomRadio,
  transform: (e: AntdOnChangeEvent<RadioGroupProps>) => {
    return e.target.value
  },
}

export const dateWidget = {
  key: 'date',
  component: DatePicker,
}

export const numberWidget = {
  key: 'number',
  component: InputNumber,
}
