import { useState, type FormEvent } from 'react'
import { useAuth } from '@/auth/useAuth'
import { Notice } from '@/components/FormStates'
import SealLogo from '@/components/SealLogo'
import { requireSupabaseClient } from '@/lib/supabase'
import { passwordProblem } from './accountText'
import ChangePasswordFields from './ChangePasswordFields'

function ChangeTemporaryPassword() {
  const { refreshProfile, signOut } = useAuth()
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const password = String(formData.get('new-password') ?? '')
    const problem = passwordProblem(password, String(formData.get('confirm-password') ?? ''))
    if (problem) {
      setErrorMessage(problem)
      return
    }
    setSubmitting(true)
    setErrorMessage(null)
    try {
      const { error } = await requireSupabaseClient().auth.updateUser({ password })
      if (error) throw error
      await refreshProfile()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to change your password.')
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6 py-10">
      <form onSubmit={(event) => void submit(event)} className="w-full max-w-md space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <SealLogo className="h-10 w-10" />
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Choose your own password</h1>
          <p className="mt-2 text-sm leading-6 text-gray-600">You signed in with a temporary password. Choose a new one to open your dashboard.</p>
        </div>
        {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
        <ChangePasswordFields />
        <button type="submit" disabled={submitting} className="h-11 w-full rounded-md bg-brand text-sm font-semibold text-white hover:bg-brand-dark disabled:cursor-wait disabled:opacity-70">
          {submitting ? 'Saving…' : 'Save password and continue'}
        </button>
        <button type="button" onClick={() => void signOut()} className="h-11 w-full rounded-md border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50">
          Sign out
        </button>
      </form>
    </main>
  )
}

export default ChangeTemporaryPassword
