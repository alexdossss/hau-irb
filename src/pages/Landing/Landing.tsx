import { Icon } from '@iconify-icon/react'

const submissionRequirements = [
  {
    title: 'The current HAU-IRB forms',
    description: 'Download them from this page',
  },
  {
    title: 'Your study protocol and instruments',
    description: 'PDF or DOCX, with version number and date in each footer',
  },
  {
    title: 'Consent and assent documents',
    description: 'Assent is needed when participants are minors',
  },
  {
    title: 'Proof of payment or an approved waiver',
    description: 'Required before review is assigned',
  },
]

const submitterGroups = [
  {
    icon: 'mdi:account-outline',
    title: 'HAU researchers',
    points: [
      'Students, faculty and staff of Holy Angel University.',
      'Sign up with your registered email. An HAU email is accepted.',
      'You submit as the Principal Investigator.',
    ],
  },
  {
    icon: 'mdi:account-multiple-outline',
    title: 'Research teams',
    points: [
      'The Principal Investigator leads the team and is the HAU-IRB contact.',
      'Co-Investigators added to a protocol group can help fill in forms and upload documents.',
      'You may also work alone.',
    ],
  },
  {
    icon: 'mdi:office-building-outline',
    title: 'Outside researchers (External)',
    points: [
      'Your institution first processes a memorandum of agreement (MOA) with the University Research Office.',
      'You then sign up with the Control Number and a scanned copy of the signed MOA.',
      'The System Administrator reviews your sign-up, and you can check its status with the code we email you.',
    ],
  },
]

const submissionSteps = [
  {
    number: '1',
    title: 'Create an account',
    description: 'Sign in with one login. Your dashboard shows a tab for each role you hold.',
  },
  {
    number: '2',
    title: 'Prepare the files',
    description: 'Use the current HAU-IRB forms. Put the version number and date in each page footer.',
  },
  {
    number: '3',
    title: 'Answer and upload',
    description: 'Answer the screening questions, then upload the files the system lists as required.',
  },
  {
    number: '4',
    title: 'Completeness check',
    description: 'The IRB Secretariat verifies the files and the proof of payment or waiver.',
  },
  {
    number: '5',
    title: 'Classification and review',
    description: 'The Chairperson or the Secretariat classifies the review. Reviewers are then assigned.',
  },
  {
    number: '6',
    title: 'Decision',
    description: 'Approval, Minor Modification, Major Modification or Disapproval, sent to the Principal Investigator.',
  },
]

const basicDocuments = [
  'Registration and Application Form (FM-AAC-IRB-2013)',
  'Protocol Assessment Form, PI part (FM-AAC-IRB-2028)',
  'Informed Consent Assessment Form (FM-AAC-IRB-2029)',
  'Study protocol',
  'Data collection forms and research instruments',
  'Diagrammatic workflow',
  'CV of the PI and study team members',
  'Proof of payment of the review fee, or approved waiver',
]

const studyDocuments = [
  'Informed consent forms in English and the local language, for studies with human participants',
  'Assent forms and a parental consent form, for studies involving minors',
  'Privacy documentation, when personal data are collected',
  'Incentive documentation, when participants receive incentives',
  'Other documents as needed, such as recruitment materials, a Memorandum of Agreement for collaborative studies, or clearances from other agencies',
]

const reviewTypes = [
  {
    icon: 'mdi:minus',
    title: 'Exempt',
    timing: '',
    tone: 'text-slate-600',
    description:
      'For protocols that do not involve human participants. It may also cover minimal-risk studies that use publicly available data. The Chairperson or an assigned qualified member makes the determination.',
  },
  {
    icon: 'mdi:clock-time-four-outline',
    title: 'Expedited',
    timing: 'About 4 weeks',
    tone: 'text-blue-600',
    description:
      'For protocols with no more than minimal risk and no vulnerable groups. A scientist and a non-scientist review the protocol.',
  },
  {
    icon: 'mdi:account-group-outline',
    title: 'Full Board',
    timing: 'About 6 weeks',
    tone: 'text-violet-600',
    description:
      'For protocols with more than minimal risk or vulnerable issues, such as research with children. At least two primary reviewers are assigned, and the Board meets once a month.',
  },
]

const postApprovalForms = [
  ['Research Progress Report Form', 'FM-AAC-IRB-2014'],
  ['Early Termination Form', 'FM-AAC-IRB-2018'],
  ['Amendment Review Form', 'FM-AAC-IRB-2020'],
  ['Protocol Deviation/Violation Report Form', 'FM-AAC-IRB-2022'],
  ['Serious Adverse Events and Reportable Negative Events Form', 'FM-AAC-IRB-2024'],
  ['Application for Continuing Review Form', 'FM-AAC-IRB-2026'],
  ['Final Report Form', 'FM-AAC-IRB-2027'],
]

function Landing() {
  return (
    <main className="bg-white md:min-w-5xl font-sans text-slate-900">
      <header className="border-b py-3 md:h-19 md:py-0 border-slate-100 bg-white">
        <div className="mx-auto flex h-full max-w-298.5 items-center justify-between gap-3 px-4 md:px-6">
          <a href="#top" className="flex items-center gap-3" aria-label="HAU-IRB home">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#921f32] text-white">
              <Icon noobserver icon="mdi:shield-check" className="text-2xl" />
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-bold leading-4 text-slate-900">HAU-IRB</span>
              <span className="text-[10px] leading-3 text-slate-500">Ethics Review System</span>
            </span>
          </a>
          <nav className="hidden items-center gap-8 text-[13px] lg:flex font-medium text-slate-700">
            <a className="transition-colors hover:text-[#921f32]" href="#requirements">Requirements</a>
            <a className="transition-colors hover:text-[#921f32]" href="#how-to-submit">How to submit</a>
            <a className="transition-colors hover:text-[#921f32]" href="#review-types">Review types</a>
            <a className="transition-colors hover:text-[#921f32]" href="#after-approval">After approval</a>
            <a className="transition-colors hover:text-[#921f32]" href="#forms">Forms</a>
            <a className="transition-colors hover:text-[#921f32]" href="/signup/status">Check External sign-up</a>
          </nav>
          <div className="flex shrink-0 items-center gap-2 md:gap-3">
            <a href="/signin" className="rounded-lg border border-slate-300 px-3 py-2 text-[13px] font-semibold text-slate-800 md:px-4 transition-colors hover:bg-slate-50">
              Sign in
            </a>
            <a href="/signup/registered-email" className="rounded-lg bg-[#921f32] px-3 py-2 text-[13px] font-semibold text-white md:px-4 transition-colors hover:bg-[#781827]">
              Create account
            </a>
          </div>
        </div>
      </header>

      <section id="top" className="bg-[#4d101c] text-white">
        <div className="mx-auto grid max-w-298.5 grid-cols-1 items-center gap-8 px-4 py-10 md:grid-cols-[1.25fr_0.9fr] md:gap-16 md:px-6 md:py-19">
          <div>
            <p className="mb-5 inline-flex rounded-full bg-[#fff4d6] px-3 py-1 text-[11px] font-medium text-[#75531b]">
              Holy Angel University Institutional Review Board
            </p>
            <h1 className="max-w-165 text-3xl md:text-[42px] font-bold leading-[1.16] tracking-tight">
              Submit your research for ethics review online
            </h1>
            <p className="mt-6 max-w-162.5 text-base leading-6 text-white/90">
              Upload the required HAU-IRB files, follow your protocol through review and decision, and submit your post-approval reports in one place.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a href="/signup/registered-email" className="rounded-lg bg-[#d4a31b] px-5 py-3 text-sm font-semibold text-[#291912] transition-colors hover:bg-[#e4b42d]">
                Create an account
              </a>
              <a href="/signin" className="rounded-lg bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100">
                Sign in
              </a>
            </div>
            <p className="mt-6 flex items-start gap-2 text-xs text-[#d5a720]">
              <Icon noobserver icon="mdi:card-account-details-outline" className="text-base" />
              For users outside HAU with an approved MOA? Sign up with your Control Number.
            </p>
          </div>

          <div className="rounded-xl bg-white p-6 text-slate-900 shadow-xl">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#fbf0f1] text-[#a41e33]">
                <Icon noobserver icon="mdi:clipboard-check-outline" className="text-[22px]" />
              </span>
              <div>
                <h2 className="text-base font-bold">Before you start</h2>
                <p className="mt-1 text-[13px] text-slate-500">What a complete submission needs</p>
              </div>
            </div>
            <ul className="space-y-4">
              {submissionRequirements.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#fbecee] text-[#a41e33]">
                    <Icon noobserver icon="mdi:check" className="text-[15px]" />
                  </span>
                  <div>
                    <p className="text-[13px] font-medium leading-5">{item.title}</p>
                    <p className="text-xs leading-4 text-slate-500">{item.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-100 bg-white py-10 md:py-16">
        <div className="mx-auto max-w-298.5 px-4 md:px-6">
          <div className="mb-6">
            <h2 className="text-xl font-bold tracking-tight">Who can submit</h2>
            <p className="mt-1 text-[13px] text-slate-500">The HAU-IRB reviews research involving human participants</p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {submitterGroups.map((group) => (
              <article key={group.title} className="rounded-xl border border-slate-200 p-6">
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#fbf0f1] text-[#a41e33]">
                    <Icon noobserver icon={group.icon} className="text-[22px]" />
                  </span>
                  <h3 className="text-[15px] font-bold">{group.title}</h3>
                </div>
                <ul className="space-y-2 text-[13px] leading-[1.55] text-slate-600">
                  {group.points.map((point) => (
                    <li key={point} className="flex items-start gap-2">
                      <span className="mt-1.75 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-to-submit" className="bg-slate-50 py-10 md:py-16">
        <div className="mx-auto max-w-298.5 px-4 md:px-6">
          <div className="mb-7">
            <h2 className="text-xl font-bold tracking-tight">How to submit</h2>
            <p className="mt-1 text-[13px] text-slate-500">Submission is done by uploading the required files</p>
          </div>
          <div className="grid grid-cols-1 gap-x-10 gap-y-7 md:grid-cols-3">
            {submissionSteps.map((step) => (
              <article key={step.number} className="flex items-start gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#f3d9dd] bg-[#fbf0f1] text-sm font-semibold text-[#9a1c30]">
                  {step.number}
                </span>
                <div>
                  <h3 className="text-sm font-bold">{step.title}</h3>
                  <p className="mt-1 text-[13px] leading-normal text-slate-600">{step.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="requirements" className="bg-white py-10 md:py-16">
        <div className="mx-auto max-w-298.5 px-4 md:px-6">
          <div className="mb-6">
            <h2 className="text-xl font-bold tracking-tight">Required files</h2>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <article className="rounded-xl border border-slate-200 p-6">
              <h3 className="text-[15px] font-bold">Basic documents</h3>
              <p className="mt-1 text-[13px] text-slate-500">Required for every protocol</p>
              <ul className="mt-4 space-y-2.5">
                {basicDocuments.map((document) => (
                  <li key={document} className="flex items-start gap-2 text-[13px] leading-5 text-slate-700">
                    <Icon noobserver icon="mdi:check" className="mt-0.5 shrink-0 text-base text-[#a41e33]" />
                    <span>{document}</span>
                  </li>
                ))}
              </ul>
            </article>
            <article className="rounded-xl border border-slate-200 p-6">
              <h3 className="text-[15px] font-bold">Study-specific documents</h3>
              <p className="mt-1 text-[13px] text-slate-500">Required when they apply</p>
              <ul className="mt-4 space-y-3">
                {studyDocuments.map((document) => (
                  <li key={document} className="flex items-start gap-2 text-[13px] leading-normal text-slate-700">
                    <Icon noobserver icon="mdi:check" className="mt-0.5 shrink-0 text-base text-[#a41e33]" />
                    <span>{document}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
          <div className="mt-6 flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 text-blue-950">
            <Icon noobserver icon="mdi:information-outline" className="mt-0.5 shrink-0 text-xl text-blue-600" />
            <div>
              <h3 className="text-[13px] font-bold text-blue-800">Review fee</h3>
              <p className="mt-1 text-xs leading-5 text-slate-700">
                Proof of payment through the official payment channels of the University, or an approved fee waiver, must be submitted before the protocol is assigned for review. Fee rates are set by University memorandum.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="review-types" className="bg-slate-50 py-10 md:py-16">
        <div className="mx-auto max-w-298.5 px-4 md:px-6">
          <div className="mb-6">
            <h2 className="text-xl font-bold tracking-tight">Review types and timelines</h2>
            <p className="mt-1 text-[13px] text-slate-500">Counted from the date the IRB Secretariat confirms a complete submission</p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {reviewTypes.map((type) => (
              <article key={type.title} className={`rounded-xl border bg-white p-6 ${type.title === 'Expedited' ? 'border-blue-200' : type.title === 'Full Board' ? 'border-violet-200' : 'border-slate-200'}`}>
                <div className="flex items-center gap-3">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 ${type.tone}`}>
                    <Icon noobserver icon={type.icon} className="text-[21px]" />
                  </span>
                  <h3 className="text-[15px] font-bold">{type.title}</h3>
                </div>
                {type.timing && (
                  <p className={`mt-4 inline-flex rounded-full border px-3 py-1 text-[11px] font-medium ${type.tone} ${type.title === 'Expedited' ? 'border-blue-200 bg-blue-50' : 'border-violet-200 bg-violet-50'}`}>
                    {type.timing}
                  </p>
                )}
                <p className="mt-4 text-[13px] leading-[1.6] text-slate-600">{type.description}</p>
              </article>
            ))}
          </div>
          <p className="mt-6 flex items-center gap-2 text-xs text-slate-600">
            <Icon noobserver icon="mdi:information-outline" className="text-base" />
            Compliance review of a resubmission ordinarily takes one to two weeks.
          </p>
        </div>
      </section>

      <section id="after-approval" className="bg-white py-10 md:py-16">
        <div className="mx-auto max-w-298.5 px-4 md:px-6">
          <div className="mb-6">
            <h2 className="text-xl font-bold tracking-tight">After approval</h2>
            <p className="mt-1 text-[13px] text-slate-500">Data collection may take place only within the approved period</p>
          </div>
          <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[0.8fr_1.2fr]">
            <article className="rounded-xl border border-slate-200 p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#fbf0f1] text-[#a41e33]">
                  <Icon noobserver icon="mdi:bell-outline" className="text-[21px]" />
                </span>
                <h3 className="text-[15px] font-bold">Clearance reminders</h3>
              </div>
              <p className="mt-4 text-[13px] leading-[1.55] text-slate-600">
                The Principal Investigator receives two notifications through the registered email and inside the system:
              </p>
              <div className="mt-4 space-y-4">
                <div className="flex items-start gap-3">
                  <Icon noobserver icon="mdi:information-slab-circle-outline" className="mt-0.5 shrink-0 text-xl text-blue-600" />
                  <div>
                    <h4 className="text-[13px] font-medium">Six to eight weeks before the clearance expires</h4>
                    <p className="text-xs leading-4 text-slate-500">Gives time to apply for continuing review at least 30 days before expiry.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Icon noobserver icon="mdi:alert-circle-outline" className="mt-0.5 shrink-0 text-xl text-amber-600" />
                  <div>
                    <h4 className="text-[13px] font-medium">On the day the clearance expires</h4>
                    <p className="text-xs leading-4 text-slate-500">Data collection must not continue under an expired clearance.</p>
                  </div>
                </div>
              </div>
            </article>

            <article id="forms" className="overflow-hidden rounded-xl border border-slate-200">
              <div className="px-6 py-5">
                <h3 className="text-[15px] font-bold">Post-approval forms</h3>
                <p className="mt-1 text-[13px] text-slate-500">Seven forms from the HAU-IRB SOP</p>
              </div>
              <table className="w-full border-collapse text-left">
                <thead className="bg-slate-50 text-[11px] font-medium text-slate-600">
                  <tr>
                    <th className="px-5 py-3 font-medium">Form</th>
                    <th className="px-4 py-3 font-medium">Code</th>
                    <th className="px-5 py-3 text-right font-medium">File</th>
                  </tr>
                </thead>
                <tbody>
                  {postApprovalForms.map(([name, code]) => (
                    <tr key={code} className="border-t border-slate-100 text-xs">
                      <td className="px-5 py-3.5 leading-4">{name}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">{code}</td>
                      <td className="px-5 py-3.5 text-right">
                        <a href="#forms" className="inline-flex items-center gap-1 font-semibold text-[#a41e33] hover:text-[#781827]">
                          <Icon noobserver icon="mdi:download-outline" className="text-[15px]" />
                          Download
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </article>
          </div>
        </div>
      </section>

      <footer className="bg-[#4d101c] py-8 text-white">
        <div className="mx-auto flex max-w-298.5 flex-col items-start gap-4 px-4 md:flex-row md:items-center md:justify-between md:px-6">
          <a href="#top" className="flex items-center gap-3" aria-label="HAU-IRB home">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#d4a31b] text-[#4d101c]">
              <Icon noobserver icon="mdi:shield-check" className="text-[23px]" />
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-bold leading-4">HAU-IRB</span>
              <span className="text-[10px] leading-3 text-white/70">Ethics Review System</span>
            </span>
          </a>
          <p className="max-w-122.5 text-left text-[11px] md:text-right leading-4 text-white/70">
            HAU Institutional Review Board, 4th Floor, San Francisco de Javier Building
            <br />
            1 Holy Angel Avenue, Santo Rosario, Angeles City 2009 · irb@hau.edu.ph
          </p>
        </div>
      </footer>
    </main>
  )
}

export default Landing