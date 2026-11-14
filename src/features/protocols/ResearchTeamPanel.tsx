import { useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { useAuth } from '@/auth/useAuth'
import ConfirmDialog from '@/components/ConfirmDialog'
import { addCoInvestigatorByEmail } from './coInvestigators'

const initialsOf = (fullName: string | undefined) =>
  fullName
    ?.split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U'

const fieldClass =
  'h-11 w-full rounded-md border bg-white px-3 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-brand/15'

function Member({ initials, name, role, tag }: { initials: string; name: string; role: string; tag: string }) {
  return (
    <li className="flex items-center gap-3 py-2">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand">{initials}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-gray-900">{name}</p>
        <p className="text-xs text-gray-500">{role}</p>
      </div>
      <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-600">{tag}</span>
    </li>
  )
}

function ResearchTeamPanel({ coInvestigatorCount, disabled = false }: { coInvestigatorCount: number; disabled?: boolean }) {
  const { profile } = useAuth()
  const [mode, setMode] = useState<'alone' | 'group'>(coInvestigatorCount > 0 ? 'group' : 'alone')
  const [email, setEmail] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [modalEmail, setModalEmail] = useState('')
  const [modalError, setModalError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const name = profile?.full_name ?? 'You'

  const openModal = () => {
    setModalEmail(email.trim())
    setModalError(null)
    setModalOpen(true)
  }

  const add = async () => {
    if (!modalEmail.trim()) {
      setModalError('Enter the registered email of the Co-Investigator.')
      return
    }
    setBusy(true)
    setModalError(null)
    try {
      const result = await addCoInvestigatorByEmail()
      if (result.status === 'not_found') {
        setModalError('The person must already have an account in this system.')
      } else if (result.status === 'unavailable') {
        setModalError(result.message)
      } else {
        setModalOpen(false)
        setEmail('')
      }
    } finally {
      setBusy(false)
    }
  }

  const optionClass = (selected: boolean) =>
    `block w-full rounded-lg border p-4 text-left ${selected ? 'border-2 border-brand bg-brand-50' : 'border-gray-200 bg-white hover:bg-gray-50'} ${disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`

  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 pb-4 pt-4 sm:px-6 sm:pb-6 sm:pt-5">
      <h2 className="text-lg font-bold leading-6 text-gray-900">Research team</h2>
      <p className="mt-1 text-sm leading-5 text-gray-500">You are the Principal Investigator and the HAU-IRB contact for this protocol.</p>

      <fieldset className="mt-4 space-y-3" disabled={disabled}>
        <legend className="sr-only">Research team type</legend>
        <label className={optionClass(mode === 'alone')}>
          <span className="flex items-center gap-3">
            <input type="radio" name="team-mode" checked={mode === 'alone'} onChange={() => setMode('alone')} className="h-4.5 w-4.5 accent-brand" />
            <span className="text-sm text-gray-900">Work alone</span>
          </span>
        </label>
        <label className={optionClass(mode === 'group')}>
          <span className="flex items-start gap-3">
            <input type="radio" name="team-mode" checked={mode === 'group'} onChange={() => setMode('group')} className="mt-0.5 h-4.5 w-4.5 accent-brand" />
            <span>
              <span className="block text-sm text-gray-900">Work with a group</span>
              <span className="mt-1 block text-sm leading-5 text-gray-500">
                Add Co-Investigators. They can edit the details and upload files, but only you can submit.
              </span>
            </span>
          </span>
        </label>
      </fieldset>

      {mode === 'group' && (
        <>
          <ul className="mt-4 divide-y divide-gray-100">
            <Member initials={initialsOf(profile?.full_name)} name={`${name} (you)`} role="Principal Investigator" tag="Contact" />
            {coInvestigatorCount > 0 && (
              <Member
                initials="CI"
                name={coInvestigatorCount === 1 ? '1 Co-Investigator' : `${coInvestigatorCount} Co-Investigators`}
                role="In this group"
                tag="Can edit"
              />
            )}
          </ul>

          <div className="mt-4">
            <label htmlFor="co-investigator-email" className="mb-1.5 block text-sm text-gray-700">Add a Co-Investigator</label>
            <div className="relative">
              <Icon noobserver icon="mdi:account-plus-outline" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-gray-400" />
              <input
                id="co-investigator-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={disabled}
                placeholder="Registered email address"
                className={`${fieldClass} border-gray-300 pl-10 focus:border-brand`}
              />
            </div>
            <p className="mt-2 text-xs leading-4 text-gray-500">The person needs an account. An HAU email is accepted.</p>
            <button
              type="button"
              onClick={openModal}
              disabled={disabled}
              className="mt-3 inline-flex h-10 items-center gap-2 rounded-md border border-gray-300 bg-white px-4 text-sm font-bold text-gray-900 hover:bg-gray-50 disabled:opacity-60"
            >
              <Icon noobserver icon="mdi:plus" className="text-lg" />
              Add to group
            </button>
          </div>
        </>
      )}

      <ConfirmDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Add a Co-Investigator"
        description="The Co-Investigator can edit the details and upload files but cannot submit the protocol. The HAU-IRB sends messages only to you."
        confirmLabel="Add to group"
        busy={busy}
        onConfirm={() => void add()}
      >
        <div>
          <label htmlFor="modal-co-investigator-email" className="mb-1.5 block text-sm text-gray-800">
            Registered email <span className="text-brand" aria-hidden="true">*</span>
          </label>
          <input
            id="modal-co-investigator-email"
            type="email"
            autoFocus
            value={modalEmail}
            onChange={(event) => setModalEmail(event.target.value)}
            aria-invalid={Boolean(modalError)}
            aria-describedby="modal-co-investigator-hint"
            className={`${fieldClass} ${modalError ? 'border-danger' : 'border-gray-300 focus:border-brand'}`}
          />
          {modalError ? (
            <p id="modal-co-investigator-hint" role="alert" className="mt-2 text-sm text-danger">{modalError}</p>
          ) : (
            <p id="modal-co-investigator-hint" className="mt-2 flex items-center gap-1.5 text-sm text-gray-600">
              <Icon noobserver icon="mdi:information-outline" className="shrink-0 text-base" />
              The person must already have an account in this system.
            </p>
          )}
        </div>
      </ConfirmDialog>
    </section>
  )
}

export default ResearchTeamPanel
