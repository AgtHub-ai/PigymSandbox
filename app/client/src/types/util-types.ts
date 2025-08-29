import { Primitive } from './common-types'

export type DeepKeyOf<T> = T extends Primitive
  ? ''
  : {
      [K in keyof T & (string | number)]: T[K] extends Primitive
        ? K
        : T[K] extends Array<any>
        ? K
        : `${K}` | `${K}.${DeepKeyOf<T[K]>}`
    }[keyof T & (string | number)]

export type DeepValue<
  T,
  P extends string
> = P extends `${infer K}.${infer Rest}`
  ? K extends keyof T
    ? T[K] extends object
      ? DeepValue<T[K], Rest>
      : never
    : never
  : P extends keyof T
  ? T[P]
  : never
