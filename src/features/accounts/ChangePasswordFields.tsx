import { RequiredMark } from '@/components/FormStates'
import { inputClass } from './accountText'

function ChangePasswordFields() {
  return (
    <>
      <label className="block text-sm font-medium text-gray-700">
        New password<RequiredMark />
        <input name="new-password" type="password" required minLength={12} autoComplete="new-password" className={inputClass} />
        <span className="mt-1 block text-xs font-normal text-gray-500">At least 12 characters</span>
      </label>
      <label className="block text-sm font-medium text-gray-700">
        Confirm new password<RequiredMark />
        <input name="confirm-password" type="password" required minLength={12} autoComplete="new-password" className={inputClass} />
      </label>
    </>
  )
}

export default ChangePasswordFields
