import {
  EditableEditor,
  EditableEditorProps,
} from '@/components/EditableEditor'
import {
  SandboxCharacterModel,
  UpdateSandboxCharacterDto,
} from '@/types/domains/sandbox.domain'

import { ApiFun } from '@/types/domains/base'
import { DeepKeyOf } from '@/types/util-types'
import _ from 'lodash'
import { serverApi } from '@/api'
import { useResettable } from '@/hooks'

export type EditInfoProps = Partial<{
  editField: DeepKeyOf<SandboxCharacterModel>
  detailData: SandboxCharacterModel
  onSuccess: (data: SandboxCharacterModel) => void
}> &
  EditableEditorProps

export const EditInfo = ({
  onSuccess,
  title,
  detailData,
  editField,
  canEdit,
  editorProps,
  isJson,
}: EditInfoProps) => {
  const {
    data: { data },
    setData: setState,
    reset: resetState,
  } = useResettable({
    data: null,
  })

  const handleCancel = () => {
    resetState()
  }
  const handleEdit = () => {
    setState((d) => {
      d.data = _.cloneDeep(detailData)
    })
  }

  const handleSave = async (newValue: string) => {
    const fn = serverApi.updateSandboxAgent as ApiFun<
      any,
      UpdateSandboxCharacterDto
    >
    const payload: any = {
      character_id: detailData.id,
    }
    _.set(payload, editField, newValue)

    await fn({
      ...payload,
    })
    const newData: any = {
      ...data,
    }
    _.set(newData, editField, newValue)
    onSuccess?.(newData)
    handleCancel()
  }

  return (
    <EditableEditor
      onSave={handleSave}
      rawValue={detailData?.[editField]}
      title={title}
      canEdit={canEdit}
      onCancel={handleCancel}
      onEdit={handleEdit}
      editorProps={editorProps}
      isJson={isJson}
    />
  )
}
