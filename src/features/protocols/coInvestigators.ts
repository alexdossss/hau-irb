export type AddCoInvestigatorResult =
  | { status: 'added' }
  | { status: 'not_found' }
  | { status: 'unavailable'; message: string }

export async function addCoInvestigatorByEmail(): Promise<AddCoInvestigatorResult> {
  return {
    status: 'unavailable',
    message: 'Adding Co-Investigators is not available yet. The database has no function that lets a Principal Investigator add one.',
  }
}
