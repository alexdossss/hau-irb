import LoadingModal from '@/components/LoadingModal'
import BrandMark from './BrandMark'

function DashboardLoading() {
  return (
    <div className="min-h-screen bg-page font-sans">
      <header className="fixed inset-x-0 top-0 z-20 flex h-16 border-b border-gray-200 bg-white xl:h-12 xl:border-b-0">
        <div className="hidden w-50 shrink-0 items-center bg-sidebar px-4 xl:flex">
          <BrandMark tone="onDark" />
        </div>
        <div className="flex items-center px-4 md:px-8 xl:hidden">
          <BrandMark tone="onLight" />
        </div>
      </header>
      <aside className="fixed bottom-0 left-0 top-12 z-10 hidden w-50 bg-sidebar xl:block" />
      <LoadingModal />
    </div>
  )
}

export default DashboardLoading
