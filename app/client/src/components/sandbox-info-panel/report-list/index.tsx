import { Button, Empty, Spin } from 'antd'
import { SandboxReportListProvider, useSandboxReportListStore } from './store'
import { nanoid, saveStringToFile } from '@/utils'
import { useEffect, useMemo } from 'react'

import { BaseFloat } from '@/components/base-float'
import { DisplayMarkdown } from '@/components/display-markdown'
import { DisplayValue } from '@/components/display-value'
import { FFIcon } from '@/components/icon'
import { FloatForm } from '@/components/float-form'
import { IconText } from '@/components/icon-text'
import { ReportStep } from '@/types/domains/sandbox.domain'
import { SandboxReportStatus } from '@/dicts/sandbox-report-status.dict'
import _ from 'lodash'
import { useImmer } from 'use-immer'
import { useLatest } from 'ahooks'
import { useResettable } from '@/hooks'

const InternalSandboxReportList = () => {
  const {
    reports,
    refresh,
    total,
    removeSandboxReport,
    loading,
    formSvc,
    onReportTimeClick,
    canEdit,
    floatFormRef,
  } = useSandboxReportListStore()

  const { data, setData } = useResettable({
    activeReport: null,
    visible: false,
  })
  const [state, setState] = useImmer({
    formatContent: '',
    steps: [],
  })
  const latest = useLatest('')
  useEffect(() => {
    let str = data?.activeReport?.content || ''
    if (latest.current === str) return
    latest.current = str

    let res = str
    const regexp = /\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d{1,6})?/
    let match
    let steps: ReportStep[] = []
    let raws: string[] = []
    while ((match = regexp.exec(str))) {
      const raw = match[0]

      str = str.replace(raw, '')
      raws = _.uniq([...raws, raw])
    }

    for (const raw of raws) {
      const id = nanoid()
      res = res.replaceAll(raw, `[${raw}](${id})`)
      steps.push({
        id,
        raw,
        value: raw,
      })
    }
    setState((s) => {
      s.steps = steps
      s.formatContent = res
    })
  }, [data?.activeReport?.content])
  const handleStepClick = (id: string) => {
    const step = state.steps.find((item) => item.id === id)
    if (canEdit) return
    setData((d) => {
      d.visible = false
      d.activeReport = null
    })
    onReportTimeClick?.(step?.raw)
  }
  return (
    <div className="h-full w-full y-scroll relative">
      <BaseFloat
        title="查看报告"
        hasFooter={false}
        visible={data.visible}
        width="80vw"
        hasSpace={false}
        fixedHeight
        onClose={() =>
          setData((d) => {
            d.visible = false
            d.activeReport = null
          })
        }
      >
        <DisplayMarkdown
          content={state.formatContent}
          components={{
            a: ({ children, ...props }) => {
              return (
                <span
                  className="cursor-pointer text-primary"
                  onClick={() => handleStepClick(props.href)}
                >
                  {children}
                </span>
              )
            },
          }}
        />
      </BaseFloat>
      <div className="w-full p-4 bg-white sticky top-0 flex gap-2 z-10  border-b border-light">
        <Button
          disabled={canEdit}
          onClick={() => floatFormRef.current?.open()}
          type="primary"
        >
          新建报告
        </Button>
        <Button
          onClick={refresh}
          icon={<FFIcon type="reload-outlined" />}
        ></Button>
      </div>
      <div className="p-4 flex flex-col gap-5">
        <Spin spinning={loading}>
          {_.isEmpty(reports) ? (
            <Empty />
          ) : (
            reports.map((item) => {
              return (
                <div
                  key={item.id}
                  className="flex bg-slate-100 p-3 rounded-md mb-5 items-center justify-between"
                >
                  <div className="flex flex-col gap-2 items-start">
                    <div className="text-xs">{item.report_name}</div>
                    <DisplayValue
                      className="text-xs"
                      tag
                      dict={SandboxReportStatus}
                      type="dict"
                      value={item.gen_status}
                    />
                  </div>
                  <div className="flex gap-2 text-xs">
                    <IconText
                      onClick={() =>
                        setData((d) => {
                          d.activeReport = item
                          d.visible = true
                        })
                      }
                      type="primary"
                    >
                      查看
                    </IconText>
                    <IconText
                      type="primary"
                      onClick={() => {
                        saveStringToFile(item.content, item.report_name, 'md')
                      }}
                    >
                      下载
                    </IconText>
                    <IconText
                      onClick={() => removeSandboxReport(item)}
                      type="danger"
                    >
                      删除
                    </IconText>
                  </div>
                </div>
              )
            })
          )}
        </Spin>
      </div>
      <FloatForm
        ref={floatFormRef}
        service={formSvc}
        initialValue={{}}
        floatProps={{
          title: '新建报告',
        }}
        items={[
          {
            label: '报告名称',
            comp: 'input',
            name: 'report_name',
            rules: [{ required: true }],
          },
        ]}
        onSuccess={() => {
          refresh()
        }}
      />
    </div>
  )
}

const SandboxReportList = () => {
  return (
    <SandboxReportListProvider>
      <InternalSandboxReportList />
    </SandboxReportListProvider>
  )
}
export default SandboxReportList
