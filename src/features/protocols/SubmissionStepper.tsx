import { Icon } from '@iconify-icon/react'

const steps = [
  { label: 'Protocol details', detail: 'Summary and screening questions' },
  { label: 'Required files', detail: 'Upload and rule-based check' },
  { label: 'Submitted', detail: 'Acknowledgement' },
]

type SubmissionStepperProps = {
  step: 1 | 2 | 3
  canOpenFiles?: boolean
  onSelect?: (step: 1 | 2) => void
}

function SubmissionStepper({ step, canOpenFiles = false, onSelect }: SubmissionStepperProps) {
  return (
    <ol aria-label="Submission steps" className="grid grid-cols-3 rounded-xl border border-gray-200 bg-white px-2 py-5 sm:px-6 sm:py-5.5">
      {steps.map((item, index) => {
        const number = (index + 1) as 1 | 2 | 3
        const active = number === step
        const done = number < step || step === 3
        const lineDone = number < step
        const clickable = Boolean(onSelect) && step !== 3 && !active && (number === 1 || (number === 2 && canOpenFiles))
        const content = (
          <>
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                done ? 'bg-brand text-white' : active ? 'border-2 border-brand bg-white text-brand' : 'border border-gray-300 bg-white text-gray-500'
              } ${clickable ? 'group-hover:ring-4 group-hover:ring-brand/10' : ''}`}
            >
              {done ? <Icon noobserver icon="mdi:check" className="text-base" /> : number}
            </span>
            <span className={`mt-2 text-sm ${active ? 'font-bold text-gray-900' : clickable ? 'text-gray-800 group-hover:text-brand' : 'text-gray-600'}`}>{item.label}</span>
            <span className="mt-0.5 hidden text-xs text-gray-500 sm:block">{item.detail}</span>
          </>
        )
        return (
          <li
            key={item.label}
            aria-current={active ? 'step' : undefined}
            className={`relative flex flex-col items-center text-center ${
              number < steps.length
                ? "after:absolute after:left-[calc(50%+22px)] after:top-3.5 after:h-px after:w-[calc(100%-44px)] " + (lineDone ? 'after:bg-brand' : 'after:bg-gray-300')
                : ''
            }`}
          >
            {clickable ? (
              <button
                type="button"
                onClick={() => onSelect?.(number as 1 | 2)}
                className="group flex flex-col items-center rounded-lg px-2 outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
                aria-label={`Go to step ${number}: ${item.label}`}
              >
                {content}
              </button>
            ) : (
              <span
                className="flex flex-col items-center px-2"
                title={onSelect && number === 2 && !canOpenFiles && step === 1 ? 'Fill in the study title and answer all screening questions first' : undefined}
              >
                {content}
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

export default SubmissionStepper
