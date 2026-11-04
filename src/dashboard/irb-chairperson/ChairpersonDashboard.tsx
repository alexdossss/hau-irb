import ChairpersonHome from './components/ChairpersonHome'
import ChairpersonSection from './components/ChairpersonSection'

function ChairpersonDashboard({ section }: { section?: string }) {
  return section ? <ChairpersonSection /> : <ChairpersonHome />
}

export default ChairpersonDashboard
