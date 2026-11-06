import { Icon } from '@iconify-icon/react'
import LoadingModal from '@/components/LoadingModal'

function DashboardLoading() {
  return (
    <div className="min-h-screen min-w-[900px] bg-[#f4f6f8] font-sans">
      <header className="fixed inset-x-0 top-0 z-20 flex h-12 bg-white">
        <div className="flex w-50 shrink-0 items-center gap-2.5 bg-[#4a0f1b] px-4 text-white">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#d4a31b] text-[#4a0f1b]">
            <Icon noobserver icon="mdi:shield-check" className="text-lg" />
          </span>
          <span className="flex flex-col gap-1">
            <span className="text-sm font-bold leading-4">HAU-IRB</span>
            <span className="text-[11px] leading-3 text-white/65">Ethics Review System</span>
          </span>
        </div>
      </header>
      <aside className="fixed bottom-0 left-0 top-12 z-10 w-50 bg-[#4a0f1b]" />
      <LoadingModal />
    </div>
  )
}

export default DashboardLoading
