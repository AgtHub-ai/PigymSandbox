import readXlsxFile, { readSheetNames } from 'read-excel-file'
import writeXlsxFile, { ColumnSchema, SheetData } from 'write-excel-file'

import _ from 'lodash'

export type ReadExcelData = {
  sheetName: string
  data: any
}
export async function readExcelData(file: File) {
  const res: ReadExcelData[] = []
  const names = await readSheetNames(file)
  for (let i = 0; i < names.length; i++) {
    const sheetName = names[i]
    const content = await readXlsxFile(file, {
      sheet: sheetName,
    })
    res.push({ sheetName, data: content })
  }
  return res
}

export type WriteExcelColumn = {
  title: string
  width?: number
  dataIndex?: string
  getValue?: (data: any) => any
}
export type WriteExcelData = {
  sheetName: string
  columns: Array<WriteExcelColumn>
  data: any[]
}
export async function writeExcel(fileName: string, inputs: WriteExcelData[]) {
  const getValue = (data: any, column: WriteExcelColumn) => {
    if (column.getValue) {
      return column.getValue(data) || ''
    }
    return _.get(data, column.dataIndex) || ''
  }

  const dataSource = inputs.map((input) => {
    const headerRows = input.columns.map((column) => {
      return { value: column.title, type: String }
    })
    return [
      headerRows,
      ...input.data.map((data) => {
        return input.columns.map((column) => {
          return {
            value: getValue(data, column),
            type: String,
          }
        })
      }),
    ]
  })

  const sheets = inputs.map((data, index) => {
    return data.sheetName
  })

  await writeXlsxFile(dataSource, {
    // schema: [],
    sheets: sheets,
    fileName,
  })
}
