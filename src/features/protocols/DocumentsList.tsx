import { useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Notice } from '@/components/FormStates'
import { openProtocolFile } from './protocolFiles'
import { documentLabels, formatDate, formatDateTime, latestVersion, multiFileTypes, type DocumentVersion, type DocumentWithVersions } from './protocolText'

function VersionLine({ version, onError }: { version: DocumentVersion; onError: (message: string) => void }) {
  return (
    <div className="flex flex-col items-start gap-2 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0 max-w-full">
        <p className="break-all text-slate-800 sm:truncate sm:break-normal">
          Upload {version.version_number}: {version.file_name}
        </p>
        <p className="text-xs text-slate-500">
          {version.footer_version ? `Version ${version.footer_version}` : 'Version not stated'}
          {version.footer_date ? `, dated ${formatDate(version.footer_date)}` : ''}
          {version.version_source === 'typed' && ' (typed by the PI)'}
          {version.version_source === 'parsed' && ' (read from the file)'}
          {` · uploaded ${formatDateTime(version.uploaded_at)}`}
        </p>
      </div>
      <button
        type="button"
        onClick={() => void openProtocolFile(version.file_path).catch((error: unknown) => onError(error instanceof Error ? error.message : 'Unable to open the file.'))}
        className="shrink-0 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
      >
        Open
      </button>
    </div>
  )
}

function DocumentsList({ documents }: { documents: DocumentWithVersions[] }) {
  const [expanded, setExpanded] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  if (documents.length === 0) {
    return <p className="text-sm text-slate-500">No files uploaded yet.</p>
  }

  return (
    <div className="space-y-3">
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {documents.map((document) => {
        const latest = latestVersion(document)
        const older = [...document.document_versions].sort((left, right) => right.version_number - left.version_number).slice(1)
        return (
          <article key={document.id} className="rounded-lg border border-slate-200 p-4">
            <div className="flex items-start gap-2">
              <Icon noobserver icon="mdi:file-document-outline" className="mt-0.5 shrink-0 text-lg text-slate-500" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">
                  {documentLabels[document.document_type]}
                  {multiFileTypes.includes(document.document_type) && <span className="font-normal text-slate-500"> · {document.title}</span>}
                </p>
                {latest && <div className="mt-2"><VersionLine version={latest} onError={setErrorMessage} /></div>}
                {older.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setExpanded(expanded === document.id ? null : document.id)}
                    className="mt-2 text-xs font-semibold text-[#921f32] hover:underline"
                  >
                    {expanded === document.id ? 'Hide earlier uploads' : `Show ${older.length} earlier upload${older.length > 1 ? 's' : ''}`}
                  </button>
                )}
                {expanded === document.id && (
                  <div className="mt-2 space-y-2 border-l-2 border-slate-200 pl-3">
                    {older.map((version) => <VersionLine key={version.id} version={version} onError={setErrorMessage} />)}
                  </div>
                )}
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export default DocumentsList
