import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Spinner } from '@/components/ui/spinner'
import { searchAccounts, type FoundAccount } from './coInvestigators'

const initialsOf = (fullName: string) =>
  fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U'

const accountTag = (account: FoundAccount) =>
  account.isExternal
    ? { label: 'External researcher', tone: 'bg-blue-50 text-blue-800' }
    : account.isIrbMember
      ? { label: 'HAU-IRB', tone: 'bg-brand-50 text-brand' }
      : { label: 'HAU', tone: 'bg-gray-100 text-gray-600' }

type AccountSearchProps = {
  label: string
  disabled?: boolean
  busy?: boolean
  error?: string | null
  excludeIds?: string[]
  onSelect: (account: FoundAccount) => void
}

function AccountSearch({ label, disabled = false, busy = false, error, excludeIds = [], onSelect }: AccountSearchProps) {
  const inputId = useId()
  const listId = useId()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<FoundAccount[]>([])
  const [open, setOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [active, setActive] = useState(0)
  const excludeKey = excludeIds.join(',')

  useEffect(() => {
    const term = query.trim()
    if (term.length < 2) {
      const reset = window.setTimeout(() => {
        setResults([])
        setSearching(false)
      }, 0)
      return () => window.clearTimeout(reset)
    }
    const timer = window.setTimeout(() => {
      setSearching(true)
      searchAccounts(term)
        .then((found) => {
          const excluded = excludeKey ? excludeKey.split(',') : []
          setResults(found.filter((account) => !excluded.includes(account.userId)))
          setSearchError(null)
          setActive(0)
        })
        .catch((failure: unknown) => setSearchError(failure instanceof Error ? failure.message : 'Unable to search accounts.'))
        .finally(() => setSearching(false))
    }, 250)
    return () => window.clearTimeout(timer)
  }, [query, excludeKey])

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const choose = (account: FoundAccount) => {
    onSelect(account)
    setQuery('')
    setResults([])
    setOpen(false)
  }

  const message = error ?? searchError
  const showList = open && query.trim().length >= 2

  return (
    <div ref={wrapperRef} className="relative">
      <label htmlFor={inputId} className="mb-1.5 block text-sm text-gray-700">{label}</label>
      <div className="relative">
        <Icon noobserver icon="mdi:magnify" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-gray-400" />
        <input
          id={inputId}
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-invalid={Boolean(message)}
          autoComplete="off"
          value={query}
          disabled={disabled || busy}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              setActive((index) => Math.min(index + 1, results.length - 1))
            } else if (event.key === 'ArrowUp') {
              event.preventDefault()
              setActive((index) => Math.max(index - 1, 0))
            } else if (event.key === 'Enter') {
              event.preventDefault()
              if (results[active]) choose(results[active])
            } else if (event.key === 'Escape') {
              setOpen(false)
            }
          }}
          placeholder="Search by name, email or Public Account ID"
          className={`h-11 w-full rounded-md border bg-white pl-10 pr-10 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-brand/15 disabled:bg-gray-50 ${message ? 'border-danger' : 'border-gray-300 focus:border-brand'}`}
        />
        {(searching || busy) && <Spinner className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-brand" />}
      </div>

      {showList && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
          {results.length === 0 ? (
            <li className="px-3 py-3 text-sm text-gray-500">{searching ? 'Searching…' : 'No matching accounts. The person must already have an HAU-IRB account.'}</li>
          ) : (
            results.map((account, index) => (
              <li
                key={account.userId}
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(account)}
                className={`flex cursor-pointer items-start gap-3 px-3 py-2 ${index === active ? 'bg-brand-50' : 'hover:bg-gray-50'}`}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand">{initialsOf(account.fullName)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-gray-900">{account.fullName}</span>
                    <span className={`shrink-0 rounded-full px-1.5 py-px text-[10px] font-semibold ${accountTag(account).tone}`}>
                      {accountTag(account).label}
                    </span>
                  </span>
                  <span className="block truncate text-xs text-gray-500">{account.email}</span>
                  <span className="block text-xs leading-4 text-gray-400">
                    {account.publicAccountId}
                    {account.affiliation ? ` · ${account.affiliation}` : ''}
                  </span>
                </span>
              </li>
            ))
          )}
        </ul>
      )}

      {message ? (
        <p role="alert" className="mt-2 text-sm text-danger">{message}</p>
      ) : (
        <p className="mt-2 text-xs leading-4 text-gray-500">Type at least 2 letters. Only people who already have an HAU-IRB account (from HAU or External researchers) appear.</p>
      )}
    </div>
  )
}

export default AccountSearch
