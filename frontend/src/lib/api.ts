import type { Contract, ContractVersion, Subscription, DiffResult } from '../types'

const BASE = '/api/v1'

async function req<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...opts?.headers },
    ...opts,
  })
  if (!res.ok) throw new Error(`${res.status}: ${await res.text().catch(() => res.statusText)}`)
  if (res.status === 204) return undefined as unknown as T
  return res.json()
}

export const api = {
  contracts: {
    list: () => req<Contract[]>('/contracts'),
    get: (id: string) => req<Contract>(`/contracts/${id}`),
    create: (body: Pick<Contract, 'name' | 'team' | 'contractType'>) =>
      req<Contract>('/contracts', { method: 'POST', body: JSON.stringify(body) }),
    versions: (id: string) => req<ContractVersion[]>(`/contracts/${id}/versions`),
    getVersion: (id: string, version: string) =>
      req<ContractVersion>(`/contracts/${id}/versions/${version}`),
    publish: (id: string, body: { spec: string; publishedBy: string; version?: string }) =>
      req<ContractVersion>(`/contracts/${id}/versions`, { method: 'POST', body: JSON.stringify(body) }),
    diff: (id: string, from: string, to: string) =>
      req<DiffResult>(`/contracts/${id}/diff?from=${from}&to=${to}`),
    subscriptions: (id: string) => req<Subscription[]>(`/contracts/${id}/subscriptions`),
    subscribe: (id: string, body: { subscriberEmail: string; subscriberTeam: string }) =>
      req<Subscription>(`/contracts/${id}/subscriptions`, { method: 'POST', body: JSON.stringify(body) }),
    unsubscribe: (contractId: string, subId: string) =>
      req<void>(`/contracts/${contractId}/subscriptions/${subId}`, { method: 'DELETE' }),
  },
}
