import { Icon } from '@iconify-icon/react'

function ExternalEmail() {
  return (
    <main className="grid min-h-screen min-w-5xl grid-cols-[minmax(380px,35%)_1fr] font-sans text-slate-900">
      <section className="flex flex-col items-center bg-[#4A0F1B] px-12 pt-10.5 text-left text-white">
        <div className="w-full max-w-81">
          <a href="/" className="flex w-fit items-center gap-3" aria-label="HAU-IRB home">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#d4a31b] text-[#4d101c]">
              <Icon noobserver icon="mdi:shield-check" className="text-xl" />
            </span>
            <span className="flex flex-col">
              <span className="text-base font-bold leading-5">HAU-IRB</span>
              <span className="text-sm leading-5 text-white/65">Ethics Review System</span>
            </span>
          </a>

          <div className="mt-13.5">
            <h1 className="text-3xl font-bold leading-tight tracking-tight">
              Sign up as an External applicant
            </h1>
            <p className="mt-4 text-sm leading-normal text-white/75">
              For researchers from institutions with an approved memorandum of agreement (MOA) with Holy Angel University.
            </p>
            <ul className="mt-9 space-y-4 text-sm leading-normal text-white/80">
              <li className="flex items-start gap-2">
                <Icon noobserver icon="mdi:check-bold" className="mt-0.5 shrink-0 text-base text-[#d4a31b]" />
                <span>The MOA is processed with the University Research Office, outside this system.</span>
              </li>
              <li className="flex items-start gap-2">
                <Icon noobserver icon="mdi:check-bold" className="mt-0.5 shrink-0 text-base text-[#d4a31b]" />
                <span>The Office sends a Control Number after the MOA is approved. One Control Number is issued for each MOA.</span>
              </li>
              <li className="flex items-start gap-2">
                <Icon noobserver icon="mdi:check-bold" className="mt-0.5 shrink-0 text-base text-[#d4a31b]" />
                <span>Approval of your account and any related fee follow the arrangements of the HAU-IRB and the University Research Office. No payment is made in this system.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="flex justify-center bg-white px-12 py-10">
        <div className="w-full max-w-110">
          <h2 className="text-[28px] font-bold leading-9 tracking-tight">External sign-up</h2>
          <p className="mt-2 text-sm leading-5 text-slate-500">
            Enter your Control Number and upload a scanned copy of the signed MOA.
          </p>

          <form className="mt-4">
            <label htmlFor="full-name" className="mb-1 block text-sm font-medium leading-5 text-slate-600">
              Full name <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon noobserver icon="mdi:account-outline" className="shrink-0 text-xl text-slate-500" />
              <input
                id="full-name"
                name="full-name"
                type="text"
                autoComplete="name"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>

            <label htmlFor="email-address" className="mb-1 mt-3 block text-sm font-medium leading-5 text-slate-600">
              Email address <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon noobserver icon="mdi:email-outline" className="shrink-0 text-xl text-slate-500" />
              <input
                id="email-address"
                name="email"
                type="email"
                autoComplete="email"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>
            <p className="mt-1 text-xs leading-4 text-slate-500">
              This becomes your login and receives the notifications.
            </p>

            <label htmlFor="institution" className="mb-1 mt-3 block text-sm font-medium leading-5 text-slate-600">
              Institution <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon noobserver icon="mdi:domain" className="shrink-0 text-xl text-slate-500" />
              <input
                id="institution"
                name="institution"
                type="text"
                autoComplete="organization"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>

            <label htmlFor="contact-number" className="mb-1 mt-3 block text-sm font-medium leading-5 text-slate-600">
              Contact number <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon noobserver icon="mdi:phone-outline" className="shrink-0 text-xl text-slate-500" />
              <input
                id="contact-number"
                name="contact-number"
                type="tel"
                autoComplete="tel"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>

            <label htmlFor="control-number" className="mb-1 mt-3 block text-sm font-medium leading-5 text-slate-600">
              Control Number <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon noobserver icon="mdi:key-outline" className="shrink-0 text-xl text-slate-500" />
              <input
                id="control-number"
                name="control-number"
                type="text"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>
            <p className="mt-1 text-xs leading-4 text-slate-500">
              Sent by the University Research Office after the MOA is approved.
            </p>

            <label htmlFor="signed-moa" className="mb-1 mt-3 block text-sm font-medium leading-5 text-slate-600">
              Scanned copy of the signed MOA <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2 rounded-md border border-slate-300 px-2 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon noobserver icon="mdi:file-upload-outline" className="shrink-0 text-xl text-slate-500" />
              <input
                id="signed-moa"
                name="signed-moa"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                className="min-w-0 flex-1 text-xs text-slate-700 file:mr-2 file:rounded file:border-0 file:bg-slate-100 file:px-2 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700"
              />
            </div>
            <p className="mt-1 text-xs leading-4 text-slate-500">PDF, JPG or PNG, up to 20 MB</p>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="password" className="mb-1 block text-sm font-medium leading-5 text-slate-600">
                  Password <span className="text-[#921f32]">*</span>
                </label>
                <div className="flex h-11 items-center gap-2 rounded-md border border-slate-300 px-3 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
                  <Icon noobserver icon="mdi:lock-outline" className="shrink-0 text-xl text-slate-500" />
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="confirm-password" className="mb-1 block text-sm font-medium leading-5 text-slate-600">
                  Confirm password <span className="text-[#921f32]">*</span>
                </label>
                <div className="flex h-11 items-center gap-2 rounded-md border border-slate-300 px-3 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
                  <Icon noobserver icon="mdi:lock-check-outline" className="shrink-0 text-xl text-slate-500" />
                  <input
                    id="confirm-password"
                    name="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
                  />
                </div>
              </div>
            </div>

            <label htmlFor="privacy-consent" className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm text-slate-600">
              <input
                id="privacy-consent"
                name="privacy-consent"
                type="checkbox"
                className="h-5 w-5 shrink-0 accent-[#921f32]"
              />
              <span>
                I agree to the processing of my personal data under the Data Privacy Act of 2012 (Republic Act No. 10173).
              </span>
            </label>

            <button type="button" className="mt-4 h-11 w-full rounded-md bg-[#921f32] text-sm font-semibold text-white transition-colors hover:bg-[#781827]">
              Submit sign-up
            </button>
          </form>

          <div className="mt-4 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs leading-4 text-slate-600">
            <Icon noobserver icon="mdi:information-outline" className="mt-0.5 shrink-0 text-base text-blue-600" />
            <p>
              Your sign-up is sent to the System Administrator. The approval of your account follows the arrangements of the HAU-IRB and the University Research Office.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}

export default ExternalEmail
