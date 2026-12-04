import type { FormEvent, RefObject } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { Notice, RequiredMark } from '@/components/FormStates'
import type { FoundAccount } from '@/features/protocols/coInvestigators'
import ResearchTeamPanel from '@/features/protocols/ResearchTeamPanel'
import SubmissionStepper from '@/features/protocols/SubmissionStepper'
import { maxFileSizeLabel } from '@/features/protocols/protocolFiles'
import { screeningHints, screeningQuestions, type Protocol, type ScreeningCondition } from '@/features/protocols/protocolText'

type Answers = Partial<Record<ScreeningCondition, boolean>>

type ProtocolDetailsStepProps = {
  formRef: RefObject<HTMLFormElement | null>
  protocol: Protocol | null
  pendingMembers: FoundAccount[]
  canOpenFiles: boolean
  onStepSelect: (step: 1 | 2) => void
  onPendingMembersChange: (members: FoundAccount[]) => void
  answers: Answers
  isExternal: boolean
  backPath: string
  saving: boolean
  errorMessage: string | null
  screeningError: string | null
  onSaveDraft: () => void
  onContinue: (event: FormEvent<HTMLFormElement>) => void
  onCancel: () => void
}

const fieldClass =
  'mt-1.5 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15'

function ProtocolDetailsStep({
  formRef,
  protocol,
  pendingMembers,
  canOpenFiles,
  onStepSelect,
  onPendingMembersChange,
  answers,
  isExternal,
  backPath,
  saving,
  errorMessage,
  screeningError,
  onSaveDraft,
  onContinue,
  onCancel,
}: ProtocolDetailsStepProps) {
  const checklist = [
    'Use the current HAU-IRB forms from Forms and requirements.',
    'Every file must show its version number and date in the page footer.',
    `Accepted files: PDF or DOCX, up to ${maxFileSizeLabel} each.`,
    ...(isExternal ? ['Proof of payment of the review fee, or an approved waiver, is part of a complete submission.'] : []),
  ]

  return (
    <form ref={formRef} key={protocol?.updated_at ?? 'new'} onSubmit={onContinue} className="mx-auto max-w-360 space-y-6 pb-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-gray-500">
            <Link to={backPath} className="hover:text-brand hover:underline">My protocols</Link>
            <Icon noobserver icon="mdi:chevron-right" className="text-base" />
            <span className="text-gray-700">New submission</span>
          </nav>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">New protocol submission</h1>
          <p className="mt-2 text-sm text-gray-600">Step 1 of 2. Fill in the basic details of the protocol. You will upload the required HAU-IRB files in the next step.</p>
        </div>
        <button
          type="button"
          onClick={onSaveDraft}
          disabled={saving}
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-md border border-gray-300 bg-white px-4 text-sm font-bold text-gray-900 hover:bg-gray-50 disabled:opacity-60"
        >
          Save draft
        </button>
      </header>

      <SubmissionStepper step={1} canOpenFiles={canOpenFiles} onSelect={onStepSelect} />

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_365px]">
        <div className="space-y-6">
          <section className="rounded-xl border border-gray-200 bg-white px-4 pb-4 pt-4 sm:px-6 sm:pb-6 sm:pt-5">
            <h2 className="text-lg font-bold leading-6 text-gray-900">Study information</h2>
            <p className="mt-1 text-sm text-gray-500">These details are stored with the protocol record.</p>
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <label className="text-sm text-gray-700 sm:col-span-2">
                Study title<RequiredMark />
                <input name="study-title" required maxLength={255} defaultValue={protocol?.study_title ?? ''} className={`${fieldClass} h-11`} />
              </label>
              <label className="text-sm text-gray-700 sm:col-span-2">
                Funding source <span className="text-gray-500">(optional)</span>
                <input name="funding-source" maxLength={150} defaultValue={protocol?.funding_source ?? ''} className={`${fieldClass} h-11`} />
              </label>
              <label className="text-sm text-gray-700 sm:col-span-2">
                Research objectives (summary)
                <textarea name="research-objectives" rows={3} defaultValue={protocol?.research_objectives ?? ''} className={`${fieldClass} min-h-22 py-2.5`} />
              </label>
              <label className="text-sm text-gray-700 sm:col-span-2">
                Methodology (summary)
                <textarea name="methodology-summary" rows={3} defaultValue={protocol?.methodology_summary ?? ''} className={`${fieldClass} min-h-22 py-2.5`} />
              </label>
              <label className="text-sm text-gray-700 sm:col-span-2">
                Target participants
                <input name="target-participants" defaultValue={protocol?.target_participants ?? ''} className={`${fieldClass} h-11`} />
              </label>
              <label className="text-sm text-gray-700">
                Sampling method
                <input name="sampling-method" maxLength={100} defaultValue={protocol?.sampling_method ?? ''} className={`${fieldClass} h-11`} />
              </label>
              <label className="text-sm text-gray-700">
                Sample size
                <span className="relative block">
                  <input name="sample-size" type="number" min={0} defaultValue={protocol?.sample_size ?? ''} className={`${fieldClass} h-11 pr-28`} />
                  <span className="pointer-events-none absolute right-3 top-1/2 mt-0.75 -translate-y-1/2 text-sm text-gray-500">participants</span>
                </span>
              </label>
            </div>
          </section>

          <fieldset className="rounded-xl border border-gray-200 bg-white px-4 pb-4 pt-4 sm:px-6 sm:pb-6 sm:pt-5" aria-describedby="screening-help" aria-invalid={Boolean(screeningError)}>
            <legend className="sr-only">Screening questions</legend>
            <h2 className="text-lg font-bold leading-6 text-gray-900" aria-hidden="true">Screening questions</h2>
            <p id="screening-help" className="mt-1 text-sm leading-5 text-gray-500">
              Your answers decide which files are required in the next step. They do not decide the review type. The Chairperson or the IRB Secretariat classifies the protocol.
            </p>
            <div className={`mt-3 divide-y divide-gray-100 ${screeningError ? 'rounded-lg ring-1 ring-danger' : ''}`}>
              {screeningQuestions.map(({ condition, question }) => (
                <div key={condition} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                  <div className="min-w-0">
                    <p className="text-sm text-gray-900">{question}</p>
                    {screeningHints[condition] && <p className="mt-1 text-xs text-gray-500">{screeningHints[condition]}</p>}
                  </div>
                  <div role="radiogroup" aria-label={question} className="inline-flex w-fit shrink-0 overflow-hidden rounded-md border border-gray-300 bg-white">
                    {(['yes', 'no'] as const).map((value) => (
                      <label key={value} className="relative cursor-pointer">
                        <input
                          type="radio"
                          name={`screening-${condition}`}
                          value={value}
                          defaultChecked={answers[condition] === undefined ? false : answers[condition] === (value === 'yes')}
                          className="peer sr-only"
                        />
                        <span className="flex h-9 w-16.5 items-center justify-center text-sm font-semibold capitalize text-gray-600 peer-checked:bg-brand peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-brand">
                          {value}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            {screeningError && <p role="alert" className="mt-2 text-sm font-medium text-danger">{screeningError}</p>}
          </fieldset>
        </div>

        <div className="space-y-6">
          <ResearchTeamPanel protocolId={protocol?.id} piUserId={protocol?.pi_user_id} pendingMembers={pendingMembers} onPendingMembersChange={onPendingMembersChange} />
          <section className="rounded-xl border border-gray-200 bg-white px-4 pb-4 pt-4 sm:px-6 sm:pb-6 sm:pt-5">
            <h2 className="text-lg font-bold leading-6 text-gray-900">Before you continue</h2>
            <ul className="mt-4 space-y-3">
              {checklist.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm leading-5 text-gray-700">
                  <Icon noobserver icon="mdi:check" className="mt-0.5 shrink-0 text-base text-brand" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-10 items-center rounded-md border border-gray-300 bg-white px-4 text-sm font-bold text-gray-900 hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 items-center gap-1.5 rounded-md bg-brand px-5 text-sm font-bold text-white hover:bg-brand-dark disabled:cursor-wait disabled:opacity-70"
        >
          {saving ? 'Saving…' : 'Continue to required files'}
          {!saving && <Icon noobserver icon="mdi:chevron-right" className="text-lg" />}
        </button>
      </div>
    </form>
  )
}

export default ProtocolDetailsStep
