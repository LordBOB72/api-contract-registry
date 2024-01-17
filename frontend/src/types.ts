export interface Contract {
  _id: string
  name: string
  team: string
  contractType: 'openapi' | 'asyncapi'
  latestVersion: string
  createdAt: string
  updatedAt: string
}

export interface ContractVersion {
  _id: string
  contractId: string
  version: string
  spec?: string
  publishedBy: string
  publishedAt: string
  breakingChanges: string[]
  changelog: string
}

export interface Subscription {
  _id: string
  contractId: string
  subscriberEmail: string
  subscriberTeam: string
  notifyOnBreaking: boolean
  notifyOnMinor: boolean
  createdAt: string
}

export interface DiffResult {
  from: string
  to: string
  contract: string
  breakingChanges: string[]
  minorChanges: string[]
  patchChanges: string[]
  suggestedBump: 'major' | 'minor' | 'patch'
}
