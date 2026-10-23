import { Icon } from "@iconify-icon/react";

function RegisteredEmail() {
  return (
    <main className="grid min-h-screen min-w-5xl grid-cols-[minmax(380px,35%)_1fr] font-sans text-slate-900">
      <section className="flex flex-col items-center bg-[#4A0F1B] px-12 pt-10.5 text-left text-white">
        <div className="w-full max-w-81">
          <a
            href="/"
            className="flex w-fit items-center gap-3"
            aria-label="HAU-IRB home"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#d4a31b] text-[#4d101c]">
              <Icon noobserver icon="mdi:shield-check" className="text-xl" />
            </span>
            <span className="flex flex-col">
              <span className="text-base font-bold leading-5">HAU-IRB</span>
              <span className="text-sm leading-5 text-white/65">
                Ethics Review System
              </span>
            </span>
          </a>

          <div className="mt-13.5">
            <h1 className="text-3xl font-bold leading-tight tracking-tight">
              Create your applicant account
            </h1>
            <p className="mt-4 text-sm leading-normal text-white/75">
              For researchers of Holy Angel University.
            </p>
            <ul className="mt-9 space-y-4 text-sm leading-normal text-white/80">
              <li className="flex items-start gap-2">
                <Icon
                  noobserver
                  icon="mdi:check-bold"
                  className="mt-0.5 shrink-0 text-base text-[#d4a31b]"
                />
                <span>Submit protocols as the Principal Investigator</span>
              </li>
              <li className="flex items-start gap-2">
                <Icon
                  noobserver
                  icon="mdi:check-bold"
                  className="mt-0.5 shrink-0 text-base text-[#d4a31b]"
                />
                <span>
                  Be added to a group as a Co-Investigator, with view-only
                  access
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Icon
                  noobserver
                  icon="mdi:check-bold"
                  className="mt-0.5 shrink-0 text-base text-[#d4a31b]"
                />
                <span>
                  Receive notifications through your registered email and inside
                  the system
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="flex justify-center bg-white px-12 py-10 max-h-3xl">
        <div className="w-full max-w-110">
          <h2 className="text-[28px] font-bold leading-9 tracking-tight">
            Create an account
          </h2>
          <p className="mt-2 text-sm leading-5 text-slate-500">
            Outside researchers without an HAU email use the External sign-up
            instead.
          </p>

          <form className="mt-3">
            <label
              htmlFor="full-name"
              className="mb-1 block text-sm font-medium leading-5 text-slate-600"
            >
              Full name <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon
                noobserver
                icon="mdi:account-outline"
                className="shrink-0 text-xl text-slate-500"
              />
              <input
                id="full-name"
                name="full-name"
                type="text"
                autoComplete="name"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>

            <label
              htmlFor="registered-email"
              className="mb-1 mt-2 block text-sm font-medium leading-5 text-slate-600"
            >
              Registered email <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon
                noobserver
                icon="mdi:email-outline"
                className="shrink-0 text-xl text-slate-500"
              />
              <input
                id="registered-email"
                name="email"
                type="email"
                autoComplete="email"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>
            <p className="mt-1 text-xs leading-4 text-slate-500">
              Used for sign-in and notifications. An HAU email is accepted where
              you have one.
            </p>

            <label
              htmlFor="college-program"
              className="mb-1 mt-2 block text-sm font-medium leading-5 text-slate-600"
            >
              College or program <span className="text-[#921f32]">*</span>
            </label>
            <div className="relative flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon
                noobserver
                icon="mdi:school-outline"
                className="shrink-0 text-xl text-slate-500"
              />
              <select
                id="college-program"
                name="college-program"
                className="h-full min-w-0 flex-1 appearance-none bg-transparent pr-7 text-sm text-slate-800 outline-none"
              >
                <option>College of Nursing</option>
                <option>College of Arts, Sciences, and Education</option>
                <option>College of Business and Accountancy</option>
                <option>College of Criminal Justice Education</option>
                <option>College of Hospitality and Tourism Management</option>
                <option>
                  College of Information and Communications Technology
                </option>
                <option>College of Engineering and Architecture</option>
                <option>Graduate School</option>
                <option>Other</option>
              </select>
              <Icon
                noobserver
                icon="mdi:chevron-down"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xl text-slate-500"
              />
            </div>

            <label
              htmlFor="contact-number"
              className="mb-1 mt-2 block text-sm font-medium leading-5 text-slate-600"
            >
              Contact number <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon
                noobserver
                icon="mdi:phone-outline"
                className="shrink-0 text-xl text-slate-500"
              />
              <input
                id="contact-number"
                name="contact-number"
                type="tel"
                autoComplete="tel"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>

            <label
              htmlFor="password"
              className="mb-1 mt-4 block text-sm font-medium leading-5 text-slate-600"
            >
              Password <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon
                noobserver
                icon="mdi:lock-outline"
                className="shrink-0 text-xl text-slate-500"
              />
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>
            <p className="mt-1 text-xs leading-4 text-slate-500">
              At least 12 characters
            </p>

            <label
              htmlFor="confirm-password"
              className="mb-1 mt-2 block text-sm font-medium leading-5 text-slate-600"
            >
              Confirm password <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon
                noobserver
                icon="mdi:lock-check-outline"
                className="shrink-0 text-xl text-slate-500"
              />
              <input
                id="confirm-password"
                name="confirm-password"
                type="password"
                autoComplete="new-password"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>

            <label
              htmlFor="privacy-consent"
              className="mt-7 flex cursor-pointer items-center gap-2.5 text-sm text-slate-600"
            >
              <input
                id="privacy-consent"
                name="privacy-consent"
                type="checkbox"
                className="h-7 w-7 accent-[#921f32]"
              />
              <span>
                I agree to the processing of my personal data under the Data
                Privacy Act of 2012 (Republic Act No. 10173).
              </span>
            </label>

            <button
              type="button"
              className="mt-4 h-11 w-full rounded-md bg-[#921f32] text-sm font-semibold text-white transition-colors hover:bg-[#781827]"
            >
              Create account
            </button>
          </form>

          <p className="mt-3 text-center text-sm font-semibold text-[#921f32]">
            Already have an account?{" "}
            <a href="/signin" className="hover:underline">
              Sign in
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}

export default RegisteredEmail;
