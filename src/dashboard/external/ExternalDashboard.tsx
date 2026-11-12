import { ApplicantSections } from '../principal-investigator/PrincipalInvestigatorDashboard'

function ExternalDashboard({ section }: { section?: string }) {
  return <ApplicantSections roleKey="external" section={section} />
}

export default ExternalDashboard
