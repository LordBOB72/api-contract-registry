import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'

export function useContracts() {
  return useQuery({ queryKey: ['contracts'], queryFn: api.contracts.list })
}

export function useContract(id: string | null) {
  return useQuery({
    queryKey: ['contracts', id],
    queryFn: () => api.contracts.get(id!),
    enabled: !!id,
  })
}

export function useVersions(contractId: string | null) {
  return useQuery({
    queryKey: ['versions', contractId],
    queryFn: () => api.contracts.versions(contractId!),
    enabled: !!contractId,
  })
}

export function useDiff(contractId: string | null, from: string | null, to: string | null) {
  return useQuery({
    queryKey: ['diff', contractId, from, to],
    queryFn: () => api.contracts.diff(contractId!, from!, to!),
    enabled: !!(contractId && from && to && from !== to),
  })
}

export function useSubscriptions(contractId: string | null) {
  return useQuery({
    queryKey: ['subscriptions', contractId],
    queryFn: () => api.contracts.subscriptions(contractId!),
    enabled: !!contractId,
  })
}

export function useCreateContract() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.contracts.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contracts'] }),
  })
}

export function usePublishVersion(contractId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { spec: string; publishedBy: string; version?: string }) =>
      api.contracts.publish(contractId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['contracts'] })
      qc.invalidateQueries({ queryKey: ['versions', contractId] })
    },
  })
}

export function useSubscribe(contractId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { subscriberEmail: string; subscriberTeam: string }) =>
      api.contracts.subscribe(contractId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['subscriptions', contractId] }),
  })
}

export function useUnsubscribe(contractId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (subId: string) => api.contracts.unsubscribe(contractId, subId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['subscriptions', contractId] }),
  })
}
