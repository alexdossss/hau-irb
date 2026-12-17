import { Icon } from '@iconify-icon/react'
import { openProtocolFile } from '@/features/protocols/protocolFiles'
import { documentLabels, formatDate, latestVersion, type DocumentWithVersions } from '@/features/protocols/protocolText'

type ProtocolFilesCardProps = {
  documents: DocumentWithVersions[]
  onError: (message: string) => void
  title?: string
  subtitle?: string
  highlightAfter?: string | null
}

function ProtocolFilesCard({ documents, onError, title = 'Protocol files', subtitle = 'View only', highlightAfter }: ProtocolFilesCardProps) {
  const files = documents.filter((document) => document.document_versions.length > 0)

  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
      <h2 className="text-lg font-bold leading-6 text-gray-900">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
      {files.length === 0 ? (
        <p className="mt-3 text-sm text-gray-500">No files uploaded.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {files.map((document) => {
            const latest = latestVersion(document)
            const revised = Boolean(highlightAfter && latest && latest.uploaded_at > highlightAfter)
            return (
              <li key={document.id} className="flex items-center gap-3 rounded-lg border border-gray-200 p-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand">
                  <Icon noobserver icon="mdi:file-document-outline" className="text-lg" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm text-gray-900">
                    {documentLabels[document.document_type]}
                    {revised && <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-px text-[11px] font-semibold text-blue-800">New version</span>}
                  </p>
                  <p className="wrap-anywhere text-xs text-gray-500">
                    {latest?.file_name}
                    {latest?.footer_version ? ` · Version ${latest.footer_version}` : ''}
                    {latest?.footer_date ? `, ${formatDate(latest.footer_date)}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (latest) void openProtocolFile(latest.file_path).catch((error: unknown) => onError(error instanceof Error ? error.message : 'Unable to open the file.'))
                  }}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1 text-sm font-bold text-brand hover:underline xl:min-h-0"
                >
                  <Icon noobserver icon="mdi:eye-outline" />
                  View
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default ProtocolFilesCard
