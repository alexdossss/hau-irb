import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import ConfirmDialog from '@/components/ConfirmDialog'
import { Notice } from '@/components/FormStates'

type SignOutDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function SignOutDialog({ open, onOpenChange }: SignOutDialogProps) {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const confirm = async () => {
    setBusy(true)
    setErrorMessage(null)
    try {
      await signOut()
      onOpenChange(false)
      navigate('/signin', { replace: true })
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to sign out.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setErrorMessage(null)
        onOpenChange(next)
      }}
      title="Sign Out"
      description="You will be signed out of the HAU-IRB Ethics Review System. Unsaved changes will be lost."
      confirmLabel="Sign Out"
      busy={busy}
      onConfirm={() => void confirm()}
    >
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
    </ConfirmDialog>
  )
}

export default SignOutDialog
