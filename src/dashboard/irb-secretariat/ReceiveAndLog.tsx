import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import ConfirmDialog from '@/components/ConfirmDialog'
import { LoadingState, Notice } from '@/components/FormStates'
import { formatDateTime, screeningQuestions, statusLabels, type Protocol, type Requirement, protocolLoadMessage } from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'

type Proponent = { full_name: string; email: string; external_institution: string | null; control_number: string | null }

const base = dashboardRolePaths['irb-secretariat']

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
      <h2 className="text-lg font-bold leading-6 text-gray-900">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
      {children}
    </section>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="mt-1 break-words text-sm text-gray-900">{children}</dd>
    </div>
  )
}

function ReceiveAndLog({ protocolId }: { protocolId: string }) {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [protocol, setProtocol] = useState<Protocol | null>(null)
  const [proponent, setProponent] = useState<Proponent | null>(null)
  const [answers, setAnswers] = useState<Record<string, boolean>>({})
  const [requirements, setRequirements] = useState<Requirement[]>([])
  const [teamCount, setTeamCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const load = useCallback(async () => {
    const client = requireSupabaseClient()
    try {
      const [protocolResult, answersResult, requirementsResult, teamResult] = await Promise.all([
        client
          .from('protocols')
          .select('*, proponent:users!protocols_pi_user_id_fkey(full_name, email, external_institution, control_number)')
          .eq('id', protocolId)
          .single(),
        client.from('protocol_screening_answers').select('*').eq('protocol_id', protocolId),
        client.rpc('get_protocol_requirements', { p_protocol_id: protocolId }),
        client.from('protocol_co_investigators').select('user_id').eq('protocol_id', protocolId).eq('invite_status', 'accepted').is('removed_at', null),
      ])
      if (protocolResult.error) throw new Error(protocolLoadMessage(protocolResult.error))
      if (answersResult.error) throw new Error(answersResult.error.message)
      if (requirementsResult.error) throw new Error(requirementsResult.error.message)
      if (teamResult.error) throw new Error(teamResult.error.message)
      const { proponent: owner, ...row } = protocolResult.data as Protocol & { proponent: Proponent | null }
      setProtocol(row)
      setProponent(owner)
      setAnswers(Object.fromEntries(answersResult.data.map((answer) => [answer.condition, answer.answer])))
      setRequirements(requirementsResult.data)
      setTeamCount(teamResult.data.length)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load the submission.')
    } finally {
      setLoading(false)
    }
  }, [protocolId])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  if (loading) return <section className="mx-auto max-w-360"><LoadingState label="Loading submission…" /></section>
  if (!protocol) {
    return (
      <section className="mx-auto max-w-360 pb-6">
        <Notice tone="error">{errorMessage ?? 'Submission not found.'}</Notice>
      </section>
    )
  }

  const required = requirements.filter((item) => item.is_required)
  const present = required.filter((item) => item.is_present)
  const filesComplete = required.length > 0 && present.length === required.length
  const isExternal = Boolean(proponent?.external_institution || proponent?.control_number)
  const received = formatDateTime(protocol.submitted_at)
  const waiting = protocol.status === 'submitted'

  return (
    <section className="mx-auto max-w-360 space-y-6 pb-10">
      <header>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-gray-500">
          <Link to={`${base}/applications`} className="hover:text-brand hover:underline">Applications</Link>
          <Icon noobserver icon="mdi:chevron-right" className="text-base" />
          <span className="text-gray-700">Receive and log</span>
        </nav>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Receive and log application</h1>
        <p className="mt-2 text-sm text-gray-600">Check the submission and enter it in the logbook. The protocol code is assigned when you confirm completeness.</p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {!waiting && <Notice tone="info">This protocol is not waiting at intake. Its status is {statusLabels[protocol.status]}.</Notice>}

      <Card title="Submission" subtitle={`Received ${received}`}>
        <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
          <Field label="Study title">{protocol.study_title}</Field>
          <Field label="Principal Investigator">{proponent?.full_name} · {proponent?.email}</Field>
          <Field label="Co-Investigators">{teamCount === 0 ? 'None' : `${teamCount} in the group`}</Field>
          <Field label="Submission type">New submission</Field>
          <Field label="Required-files check">
            <span className={`inline-flex rounded-full border px-3 py-0.5 text-xs font-semibold ${filesComplete ? 'border-success/30 bg-success-bg text-success' : 'border-amber-200 bg-warning-bg text-warning'}`}>
              {filesComplete ? 'Complete' : 'Incomplete'}, {present.length} of {required.length}
            </span>
          </Field>
          <Field label="Screening answers">
            <span className="flex flex-wrap gap-2">
              {screeningQuestions.map(({ condition }) => (
                <span key={condition} className={`rounded-full border px-3 py-0.5 text-xs ${answers[condition] ? 'border-amber-200 bg-warning-bg text-warning' : 'border-gray-200 bg-gray-100 text-gray-600'}`}>
                  {condition.replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase())}: {answers[condition] ? 'Yes' : 'No'}
                </span>
              ))}
            </span>
          </Field>
        </dl>
      </Card>

      {isExternal && (
        <Card title="Outside researchers">
          <p className="mt-2 max-w-2xl text-sm leading-5 text-gray-600">
            This submission is from another institution. Check that the institution has an MOA or MOU with HAU before logging it. Control Number: {proponent?.control_number ?? 'not recorded'}.
          </p>
        </Card>
      )}

      <Card title="Protocol code" subtitle="SOP 2, Step 2: the year of submission and the chronological number of received protocols">
        <div className="mt-4 rounded-lg border border-brand-200 bg-brand-50 px-5 py-4">
          <p className="text-xs text-gray-500">Protocol code</p>
          <p className="mt-1 text-sm font-semibold text-brand">Assigned automatically when you confirm completeness in the next step</p>
        </div>
        <p className="mt-4 rounded-lg bg-gray-100 px-4 py-3 text-sm text-gray-600">
          This action is recorded under {profile?.full_name ?? 'you'}, IRB Secretariat, with the date and time.
        </p>
      </Card>

      <Card title="Logbook entry" subtitle="Entered with the code when completeness is confirmed">
        <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-3">
          <Field label="Study code">{protocol.protocol_code ?? 'Pending'}</Field>
          <Field label="Title of the study">{protocol.study_title}</Field>
          <Field label="Proponent">{proponent?.full_name}</Field>
          <Field label="Date of submission">{received}</Field>
          <Field label="Received by">{profile?.full_name ?? 'You'} (you)</Field>
        </dl>
        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-gray-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Link to={`${base}/completeness/${protocol.id}`} className={`${'inline-flex h-10 items-center justify-center rounded-md border border-gray-300 bg-white px-4 text-sm font-bold text-gray-900 hover:bg-gray-50'}`}>
            Return to PI
          </Link>
          <button
            type="button"
            disabled={!waiting}
            onClick={() => setConfirmOpen(true)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand px-5 text-sm font-bold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60 sm:min-w-80"
          >
            Log and continue to completeness
            <Icon noobserver icon="mdi:chevron-right" className="text-lg" />
          </button>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Log this application?"
        description="You continue to the completeness check. The protocol code is assigned and the logbook entry is written when you confirm it there."
        confirmLabel="Continue"
        onConfirm={() => navigate(`${base}/completeness/${protocol.id}`)}
      >
        <dl className="grid grid-cols-[7rem_1fr] gap-y-2 text-sm">
          <dt className="text-gray-500">Received</dt>
          <dd className="text-gray-900">{received}</dd>
          <dt className="text-gray-500">Logged by</dt>
          <dd className="text-gray-900">{profile?.full_name ?? 'You'}</dd>
        </dl>
      </ConfirmDialog>
    </section>
  )
}

export default ReceiveAndLog
