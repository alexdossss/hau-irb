import { FunctionsHttpError } from '@supabase/supabase-js'
import { getSupabaseConfig, requireSupabaseClient } from '@/lib/supabase'
import type { DocumentType } from './protocolText'

const maxFileSize = 10 * 1024 * 1024
export const maxFileSizeLabel = '10 MB'
const documentMimeTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
const paymentMimeTypes = ['application/pdf', 'image/jpeg', 'image/png']

export function acceptFor(documentType: DocumentType) {
  return documentType === 'proof_of_payment' ? '.pdf,.jpg,.jpeg,.png' : '.pdf,.docx'
}

export type FileProblem = { kind: 'type' | 'size'; message: string }

export function checkFile(documentType: DocumentType, file: File): FileProblem | null {
  const allowed = documentType === 'proof_of_payment' ? paymentMimeTypes : documentMimeTypes
  if (!allowed.includes(file.type)) {
    return {
      kind: 'type',
      message: documentType === 'proof_of_payment' ? 'Proof of payment must be a PDF, JPG or PNG file.' : 'Protocol documents must be PDF or DOCX files.',
    }
  }
  if (file.size > maxFileSize) {
    return { kind: 'size', message: `${file.name} is ${formatFileSize(file.size)}. Files must be up to ${maxFileSizeLabel}.` }
  }
  return null
}

export async function invokeFunction<T>(name: string, body: FormData | Record<string, unknown>) {
  const client = requireSupabaseClient()
  const { data, error } = await client.functions.invoke(name, { body })
  if (error instanceof FunctionsHttpError) {
    const response: { error?: string } | null = await error.context.json().catch(() => null)
    throw new Error(response?.error ?? error.message)
  }
  if (error) throw error
  return data as T
}

function sendWithProgress(url: string, headers: Record<string, string>, file: File, onProgress: (fraction: number) => void, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', url)
    signal?.addEventListener('abort', () => request.abort())
    request.onabort = () => reject(new DOMException('The upload was cancelled.', 'AbortError'))
    Object.entries(headers).forEach(([name, value]) => request.setRequestHeader(name, value))
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total)
    }
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        onProgress(1)
        resolve()
        return
      }
      let message = 'Unable to upload the file.'
      try {
        const body = JSON.parse(request.responseText) as { message?: string; error?: string }
        message = body.message ?? body.error ?? message
      } catch {
        message = request.statusText || message
      }
      reject(new Error(message))
    }
    request.onerror = () => reject(new Error('The upload failed. Check your connection and try again.'))
    request.send(file)
  })
}

export async function uploadProtocolFile(protocolId: string, file: File, onProgress?: (fraction: number) => void, signal?: AbortSignal) {
  const client = requireSupabaseClient()
  const safeName = file.name.replace(/[^A-Za-z0-9._-]/g, '_').slice(-80) || 'file'
  const path = `${protocolId}/${crypto.randomUUID()}-${safeName}`

  if (!onProgress) {
    const { error } = await client.storage.from('protocol-files').upload(path, file, { contentType: file.type, upsert: false })
    if (error) throw error
    return path
  }

  const { data } = await client.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Your session has ended. Sign in again to upload files.')
  const { url, anonKey } = getSupabaseConfig()
  if (!url || !anonKey) throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.')
  const objectPath = path.split('/').map(encodeURIComponent).join('/')
  await sendWithProgress(
    `${url}/storage/v1/object/protocol-files/${objectPath}`,
    {
      Authorization: `Bearer ${token}`,
      apikey: anonKey,
      'Content-Type': file.type,
      'x-upsert': 'false',
      'cache-control': '3600',
    },
    file,
    onProgress,
    signal,
  )
  return path
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export async function readDocumentVersion(path: string) {
  try {
    return await invokeFunction<{ version: string | null; date: string | null; found: boolean }>('read-document-version', { path })
  } catch {
    return { version: null, date: null, found: false }
  }
}

export async function openProtocolFile(path: string) {
  const client = requireSupabaseClient()
  const { data, error } = await client.storage.from('protocol-files').createSignedUrl(path, 120)
  if (error) throw error
  window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
}
