import { FunctionsHttpError } from '@supabase/supabase-js'
import { requireSupabaseClient } from '@/lib/supabase'
import type { DocumentType } from './protocolText'

const maxFileSize = 10 * 1024 * 1024
const documentMimeTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
const paymentMimeTypes = ['application/pdf', 'image/jpeg', 'image/png']

export function acceptFor(documentType: DocumentType) {
  return documentType === 'proof_of_payment' ? '.pdf,.jpg,.jpeg,.png' : '.pdf,.docx'
}

export function checkFile(documentType: DocumentType, file: File) {
  const allowed = documentType === 'proof_of_payment' ? paymentMimeTypes : documentMimeTypes
  if (!allowed.includes(file.type)) {
    return documentType === 'proof_of_payment' ? 'Proof of payment must be a PDF, JPG or PNG file.' : 'Protocol documents must be PDF or DOCX files.'
  }
  if (file.size > maxFileSize) {
    return 'Files must be 10 MB or smaller.'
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

export async function uploadProtocolFile(protocolId: string, file: File) {
  const client = requireSupabaseClient()
  const safeName = file.name.replace(/[^A-Za-z0-9._-]/g, '_').slice(-80) || 'file'
  const path = `${protocolId}/${crypto.randomUUID()}-${safeName}`
  const { error } = await client.storage.from('protocol-files').upload(path, file, { contentType: file.type, upsert: false })
  if (error) throw error
  return path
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
