import { Icon } from "@iconify-icon/react";
import SealLogo from '@/components/SealLogo'
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/auth/useAuth";
import { dashboardRolePaths } from "@/lib/dashboardRoles";
import { contactNumberProps } from "@/features/accounts/accountText";
import { departments } from "@/lib/departments";
import ResearcherTypeSelect from "../ResearcherTypeSelect";

function RegisteredEmail() {
  const { signUp, verifySignUpCode, resendSignUpCode } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isInternal, setIsInternal] = useState(searchParams.get("type") === "internal");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  const handleVerify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!pendingEmail) return;
    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    const code = String(new FormData(event.currentTarget).get("code") ?? "").replace(/\s/g, "");

    try {
      await verifySignUpCode(pendingEmail, code);
      navigate(dashboardRolePaths["principal-investigator"], { replace: true });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "The code is not correct or has expired.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!pendingEmail) return;
    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await resendSignUpCode(pendingEmail);
      setSuccessMessage("A new code was sent to your email.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to send a new code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirm-password") ?? "");
    const email = String(formData.get("email") ?? "").trim().toLowerCase();

    if (!["hau.edu.ph", "student.hau.edu.ph"].includes(email.split("@")[1] ?? "")) {
      setErrorMessage("Use your @hau.edu.ph or @student.hau.edu.ph email. If you are from outside HAU, choose External researcher.");
      setSubmitting(false);
      return;
    }

    if (password.length < 12) {
      setErrorMessage("Password must be at least 12 characters.");
      setSubmitting(false);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("The passwords do not match.");
      setSubmitting(false);
      return;
    }

    if (!formData.get("privacy-consent")) {
      setErrorMessage("Please agree to the personal data processing notice to continue.");
      setSubmitting(false);
      return;
    }

    try {
      const result = await signUp({
        fullName: String(formData.get("full-name") ?? "").trim(),
        email,
        institutionalAffiliation: String(formData.get("college-program") ?? ""),
        contactNumber: String(formData.get("contact-number") ?? "").trim(),
        password,
      });

      if (result.confirmationRequired) {
        setPendingEmail(email);
        setSuccessMessage(`We sent a code to ${email}. Enter it below to finish creating your account.`);
        form.reset();
      } else {
        navigate(dashboardRolePaths["principal-investigator"], { replace: true });
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to create your account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="grid min-h-screen grid-cols-1 md:grid-cols-[minmax(380px,35%)_1fr] xl:grid-cols-[560px_1fr] font-sans text-gray-900">
      <section className="flex flex-col items-center bg-sidebar px-6 py-5 text-left text-white md:px-12 md:pb-0 md:pt-10.5 xl:items-start xl:px-16 xl:pt-14">
        <div className="w-full max-w-81 xl:max-w-108">
          <a
            href="/"
            className="flex w-fit items-center gap-3"
            aria-label="HAU-IRB home"
          >
            <SealLogo className="h-9 w-9" />
            <span className="flex flex-col">
              <span className="text-base font-bold leading-5">HAU-IRB</span>
              <span className="text-xs leading-4 text-white/65">
                Ethics Review System
              </span>
            </span>
          </a>

          <div className="mt-13.5 hidden md:block xl:mt-17">
            <h1 className="text-3xl font-bold leading-tight tracking-tight xl:text-[32px] xl:leading-10">
              Create your researcher account
            </h1>
            <p className="mt-4 text-sm leading-normal text-white/75 xl:mt-5 xl:text-base xl:leading-6">
              For Principal Investigators from Holy Angel University and from outside HAU.
            </p>
            <ul className="mt-9 space-y-4 text-sm leading-normal text-white/80 xl:mt-12 xl:space-y-3 xl:text-[15px] xl:leading-[21px]">
              <li className="flex items-start gap-2">
                <Icon
                  noobserver
                  icon="mdi:check-bold"
                  className="mt-0.5 shrink-0 text-base text-gold"
                />
                <span>Submit protocols as the Principal Investigator</span>
              </li>
              <li className="flex items-start gap-2">
                <Icon
                  noobserver
                  icon="mdi:check-bold"
                  className="mt-0.5 shrink-0 text-base text-gold"
                />
                <span>
                  Join a protocol group as a Co-Investigator and help fill in its
                  forms and files
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Icon
                  noobserver
                  icon="mdi:check-bold"
                  className="mt-0.5 shrink-0 text-base text-gold"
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

      <section className="flex min-w-0 items-center justify-center bg-white px-6 py-8 md:px-12 md:py-10">
        <div className="w-full max-w-110">
          <h2 className="text-[28px] font-bold leading-9 tracking-tight">
            Create an account
          </h2>
          <p className="mt-4 text-sm leading-5.5 text-gray-500 xl:mt-6 xl:text-[15px]">
            Choose where you are from. We then show the details you need to fill
            in.
          </p>

          {!pendingEmail && (
            <ResearcherTypeSelect value={isInternal ? "internal" : ""} onInternal={() => setIsInternal(true)} />
          )}

          {!pendingEmail && !isInternal ? null : pendingEmail ? (
          <form className="mt-5 xl:mt-6" onSubmit={(event) => void handleVerify(event)}>
            {errorMessage && (
              <p role="alert" className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {errorMessage}
              </p>
            )}
            {successMessage && (
              <p role="status" className="mb-3 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
                {successMessage}
              </p>
            )}
            <label htmlFor="code" className="mb-1.5 block text-sm leading-5 text-gray-600">
              Email code <span className="text-brand">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-gray-300 px-3.5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
              <input
                id="code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                className="h-full min-w-0 flex-1 bg-transparent text-sm tracking-[0.3em] text-gray-800 outline-none"
              />
            </div>
            <p className="mt-1.5 text-xs leading-4 text-gray-500">
              Check your Outlook inbox for the code from HAU-IRB.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="mt-6 h-10 w-full rounded-md bg-brand text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:cursor-wait disabled:opacity-70"
            >
              {submitting ? "Checking…" : "Confirm and finish"}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleResend()}
              className="mt-2 h-11 w-full rounded-md border border-gray-300 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-wait disabled:opacity-70"
            >
              Send a new code
            </button>
          </form>
          ) : (
          <form className="mt-5 xl:mt-6" onSubmit={(event) => void handleSubmit(event)}>
            {errorMessage && (
              <p role="alert" className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {errorMessage}
              </p>
            )}
            {successMessage && (
              <p role="status" className="mb-3 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
                {successMessage}
              </p>
            )}
            <label
              htmlFor="full-name"
              className="mb-1.5 block text-sm leading-5 text-gray-600"
            >
              Full name <span className="text-brand">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-gray-300 px-3.5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
              <input
                id="full-name"
                name="full-name"
                type="text"
                autoComplete="name"
                required
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-gray-800 outline-none"
              />
            </div>

            <label
              htmlFor="registered-email"
              className="mb-1.5 mt-5 block text-sm leading-5 text-gray-600"
            >
              Registered email <span className="text-brand">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-gray-300 px-3.5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
              <input
                id="registered-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-gray-800 outline-none"
              />
            </div>
            <p className="mt-1.5 text-xs leading-4 text-gray-500">
              Use your @hau.edu.ph or @student.hau.edu.ph email. It is used for
              sign-in and notifications.
            </p>

            <label
              htmlFor="college-program"
              className="mb-1.5 mt-5 block text-sm leading-5 text-gray-600"
            >
              College or program <span className="text-brand">*</span>
            </label>
            <div className="relative flex h-11 items-center gap-2.5 rounded-md border border-gray-300 px-3.5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
              <select
                id="college-program"
                name="college-program"
                required
                defaultValue=""
                className="h-full min-w-0 flex-1 appearance-none bg-transparent pr-7 text-sm text-gray-800 outline-none"
              >
                <option value="" disabled>Select…</option>
                {departments.map((department) => (
                  <option key={department}>{department}</option>
                ))}
              </select>
              <Icon
                noobserver
                icon="mdi:chevron-down"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xl text-gray-500"
              />
            </div>

            <label
              htmlFor="contact-number"
              className="mb-1.5 mt-5 block text-sm leading-5 text-gray-600"
            >
              Contact number <span className="text-brand">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-gray-300 px-3.5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
              <input
                id="contact-number"
                name="contact-number"
                {...contactNumberProps}
                autoComplete="tel"
                required
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-gray-800 outline-none"
              />
            </div>

            <label
              htmlFor="password"
              className="mb-1.5 mt-5 block text-sm leading-5 text-gray-600"
            >
              Password <span className="text-brand">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-gray-300 px-3.5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-gray-800 outline-none"
              />
            </div>
            <p className="mt-1.5 text-xs leading-4 text-gray-500">
              At least 12 characters
            </p>

            <label
              htmlFor="confirm-password"
              className="mb-1.5 mt-5 block text-sm leading-5 text-gray-600"
            >
              Confirm password <span className="text-brand">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-gray-300 px-3.5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
              <input
                id="confirm-password"
                name="confirm-password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-gray-800 outline-none"
              />
            </div>

            <label
              htmlFor="privacy-consent"
              className="mt-6 flex cursor-pointer items-start gap-2.5 text-sm text-gray-600"
            >
              <input
                id="privacy-consent"
                name="privacy-consent"
                type="checkbox"
                required
                className="h-4.5 w-4.5 shrink-0 accent-brand"
              />
              <span>
                I agree to the processing of my personal data under the Data
                Privacy Act of 2012 (Republic Act No. 10173).
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 h-10 w-full rounded-md bg-brand text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:cursor-wait disabled:opacity-70"
            >
              {submitting ? "Creating account…" : "Create account"}
            </button>
          </form>
          )}

          <p className="mt-6 text-center text-sm font-bold text-brand">
            Already have an account?{" "}
            <Link to="/signin" className="hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default RegisteredEmail;
