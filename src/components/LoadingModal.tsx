import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'

function LoadingModal() {
  return (
    <Dialog open>
      <DialogContent showCloseButton={false} className="w-auto justify-items-center rounded-2xl bg-white p-6 sm:max-w-none">
        <DialogTitle className="sr-only">Loading your account</DialogTitle>
        <Spinner className="size-8 text-[#921f32]" />
      </DialogContent>
    </Dialog>
  )
}

export default LoadingModal
