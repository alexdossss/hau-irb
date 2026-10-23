import { Icon } from '@iconify-icon/react'

function Signin() {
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
              One login for every role you hold
            </h1>
            <p className="mt-4 text-sm leading-normal text-white/75">
              If you hold more than one role, your dashboard shows a separate tab for each one.
            </p>
            <ul className="mt-9 space-y-4 text-sm leading-normal text-white/80">
              <li className="flex items-start gap-2">
                <Icon noobserver icon="mdi:check-bold" className="mt-0.5 shrink-0 text-base text-[#d4a31b]" />
                <span>Submit protocols by uploading the required HAU-IRB files</span>
              </li>
              <li className="flex items-start gap-2">
                <Icon noobserver icon="mdi:check-bold" className="mt-0.5 shrink-0 text-base text-[#d4a31b]" />
                <span>Follow the status of each protocol and its deadlines</span>
              </li>
              <li className="flex items-start gap-2">
                <Icon noobserver icon="mdi:check-bold" className="mt-0.5 shrink-0 text-base text-[#d4a31b]" />
                <span>Submit post-approval reports and receive clearance reminders</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="flex justify-center bg-white px-12 py-10 max-h-3xl">
        <div className="w-full max-w-110">
          <h2 className="text-[28px] font-bold leading-9 tracking-tight">Sign in</h2>
          <p className="mt-4 text-sm leading-5 text-slate-500">
            Use your registered email. An HAU email is accepted.
          </p>

          <form className="mt-5">
            <label htmlFor="registered-email" className="mb-2 block text-sm font-medium leading-5 text-slate-600">
              Registered email
            </label>
            <div className="flex h-12 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon noobserver icon="mdi:email-outline" className="shrink-0 text-xl text-slate-500" />
              <input
                id="registered-email"
                name="email"
                type="email"
                autoComplete="email"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>

            <label htmlFor="password" className="mb-2 mt-6 block text-sm font-medium leading-5 text-slate-600">
              Password
            </label>
            <div className="flex h-12 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon noobserver icon="mdi:lock-outline" className="shrink-0 text-xl text-slate-500" />
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>

            <div className="mt-6 flex items-center justify-between">
              <label htmlFor="keep-signed-in" className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600">
                <input
                  id="keep-signed-in"
                  name="keep-signed-in"
                  type="checkbox"
                  defaultChecked
                  className="h-5 w-5 accent-[#921f32]"
                />
                Keep me signed in
              </label>
              <a href="#forgot-password" className="text-sm font-semibold text-[#921f32] hover:underline">
                Forgot password?
              </a>
            </div>

            <button type="button" className="mt-7 h-12 w-full rounded-md bg-[#921f32] text-sm font-semibold text-white transition-colors hover:bg-[#781827]">
              Sign in
            </button>
          </form>

          <div className="mt-5 border-t border-slate-200 pt-5">
            <p className="text-sm font-bold leading-5">New here?</p>
            <div className="mt-5 flex flex-col items-start gap-3">
              <a href="/signup/registered-email" className="inline-flex items-center gap-1 text-sm font-semibold text-[#921f32] hover:underline">
                Create an applicant account
                <Icon noobserver icon="mdi:chevron-right" className="text-base" />
              </a>
              <a href="/signup/external-email" className="inline-flex items-center gap-1 text-sm font-semibold text-[#921f32] hover:underline">
                From outside HAU? Sign up with your Control Number
                <Icon noobserver icon="mdi:chevron-right" className="text-base" />
              </a>
            </div>
            <div className="mt-6 flex items-start gap-2.5 rounded-lg bg-slate-100 px-4 py-3.5 text-sm leading-normal text-slate-500">
              <Icon noobserver icon="mdi:information-outline" className="mt-0.5 shrink-0 text-lg" />
              <p>Roles for IRB members and staff are assigned by the System Administrator.</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

export default Signin
