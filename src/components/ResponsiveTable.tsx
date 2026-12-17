import type { ReactNode } from 'react'

export type TableColumn<T> = {
  key: string
  header: string
  cell: (row: T) => ReactNode
  className?: string
  align?: 'left' | 'right'
  mobileLabel?: string | false
}

type ResponsiveTableProps<T> = {
  rows: T[]
  columns: TableColumn<T>[]
  rowKey: (row: T) => string
  label: string
  className?: string
}

function ResponsiveTable<T>({ rows, columns, rowKey, label, className = '' }: ResponsiveTableProps<T>) {
  return (
    <div className={className}>
      <div className="hidden overflow-x-auto md:block">
        <table aria-label={label} className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500">
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col" className={`px-4 py-3 font-semibold lg:px-6 ${column.align === 'right' ? 'text-right' : ''}`}>
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((column) => (
                  <td key={column.key} className={`px-4 py-4 lg:px-6 ${column.align === 'right' ? 'text-right' : ''} ${column.className ?? ''}`}>
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul aria-label={label} className="space-y-3 p-4 md:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)} className="rounded-lg border border-gray-200 bg-white p-4">
            <dl className="space-y-2 text-sm">
              {columns.map((column) => {
                const mobileLabel = column.mobileLabel === undefined ? column.header : column.mobileLabel
                return mobileLabel ? (
                  <div key={column.key} className="grid grid-cols-[7.5rem_1fr] gap-3">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{mobileLabel}</dt>
                    <dd className="min-w-0 break-words text-gray-800">{column.cell(row)}</dd>
                  </div>
                ) : (
                  <div key={column.key} className="pt-1">
                    {column.cell(row)}
                  </div>
                )
              })}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default ResponsiveTable
