import { useNavigate } from 'react-router-dom'
import { RequiredMark } from '@/components/FormStates'
import { inputClass, piTypeLabels } from '@/features/accounts/accountText'

function ResearcherTypeSelect({ value, onInternal }: { value: '' | 'internal' | 'external'; onInternal?: () => void }) {
  const navigate = useNavigate()

  const change = (next: string) => {
    if (next === 'external') navigate('/signup/external-email')
    else if (onInternal) onInternal()
    else navigate('/signup/registered-email?type=internal')
  }

  return (
    <label className="mt-5 block text-sm leading-5 text-gray-600">
      Principal Investigator type<RequiredMark />
      <select value={value} onChange={(event) => change(event.target.value)} className={inputClass}>
        <option value="" disabled>Select…</option>
        <option value="internal">{piTypeLabels.internal}</option>
        <option value="external">{piTypeLabels.external}</option>
      </select>
    </label>
  )
}

export default ResearcherTypeSelect
