import { useCallback, useEffect, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import ConfirmDialog from '@/components/ConfirmDialog'
import { LoadingState, Notice } from '@/components/FormStates'
import { formatDateTime } from '@/features/protocols/protocolText'
import { requireSupabaseClient } from '@/lib/supabase'

type Setting = { setting_key: string; setting_value: string | null; updated_at: string }

const settingInfo: Record<string, { title: string; description: string }> = {
  notification_emails: {
    title: 'Notification emails',
    description: 'Every in-app notification is also sent to the recipient\'s registered email within about a minute (NFR-07). Needs Brevo set up in Supabase first.',
  },
  external_email_code: {
    title: 'Email code for external researchers',
    description: 'External researchers must confirm their email with a 6-digit code before they sign up.',
  },
}

function SystemSettings() {
  const [settings, setSettings] = useState<Setting[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<{ key: string; value: string } | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [chain, setChain] = useState<{ checked: number; broken: number | null } | null>(null)

  const load = useCallback(async () => {
    try {
      const { data, error } = await requireSupabaseClient().from('system_settings').select('setting_key, setting_value, updated_at').order('setting_key')
      if (error) throw new Error(error.message)
      setSettings(data.filter((setting) => settingInfo[setting.setting_key]))
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load the settings.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const save = async () => {
    if (!pending) return
    setBusy(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      const { error } = await requireSupabaseClient().rpc('set_system_setting', { p_key: pending.key, p_value: pending.value })
      if (error) throw new Error(error.message)
      setSuccessMessage(`${settingInfo[pending.key].title} switched ${pending.value}.`)
      setPending(null)
      await load()
    } catch (error) {
      setPending(null)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save the setting.')
    } finally {
      setBusy(false)
    }
  }

  const verify = async () => {
    setBusy(true)
    setErrorMessage(null)
    try {
      const { data, error } = await requireSupabaseClient().rpc('verify_audit_chain')
      if (error) throw new Error(error.message)
      const result = data[0]
      setChain({ checked: result?.entries_checked ?? 0, broken: result?.first_broken_id ?? null })
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to verify the audit log.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-[1100px] space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">System settings</h1>
        <p className="mt-2 text-sm text-gray-600">Each change is recorded in the audit log.</p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}

      <section className="rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <LoadingState label="Loading settings…" />
        ) : (
          <ul className="divide-y divide-gray-100">
            {settings.map((setting) => {
              const on = setting.setting_value === 'on'
              const info = settingInfo[setting.setting_key]
              return (
                <li key={setting.setting_key} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900">{info.title}</p>
                    <p className="mt-1 text-sm text-gray-600">{info.description}</p>
                    <p className="mt-1 text-xs text-gray-500">Last changed {formatDateTime(setting.updated_at)}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label={info.title}
                    aria-checked={on}
                    disabled={busy}
                    onClick={() => setPending({ key: setting.setting_key, value: on ? 'off' : 'on' })}
                    className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-md px-4 text-sm font-semibold disabled:opacity-60 ${on ? 'bg-brand text-white hover:bg-brand-dark' : 'border border-gray-300 bg-white text-gray-800 hover:bg-gray-50'}`}
                  >
                    <Icon noobserver icon={on ? 'mdi:toggle-switch' : 'mdi:toggle-switch-off-outline'} className="text-xl" />
                    {on ? 'On' : 'Off'}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-gray-200 bg-white px-5 py-4">
        <h2 className="text-base font-bold text-gray-900">Audit log integrity</h2>
        <p className="mt-1 text-sm text-gray-600">Each audit entry stores a fingerprint of the entry before it, so any change to past entries can be detected (NFR-03).</p>
        <button type="button" disabled={busy} onClick={() => void verify()} className="mt-3 h-10 rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60">
          Verify the audit log
        </button>
        {chain && (
          <div className="mt-3">
            {chain.broken === null ? (
              <Notice tone="success">All {chain.checked} entries are intact.</Notice>
            ) : (
              <Notice tone="error">Entry {chain.broken} does not match its fingerprint. {chain.checked} entries before it are intact.</Notice>
            )}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pending)}
        onOpenChange={(open) => !open && setPending(null)}
        title={pending ? `Switch ${settingInfo[pending.key].title.toLowerCase()} ${pending.value}?` : ''}
        description={pending?.key === 'notification_emails' && pending.value === 'on' ? 'Emails go to every account\'s registered address from now on. Make sure Brevo is set up in Supabase.' : 'The change takes effect immediately.'}
        confirmLabel={pending ? `Switch ${pending.value}` : 'Save'}
        busy={busy}
        onConfirm={() => void save()}
      />
    </section>
  )
}

export default SystemSettings
