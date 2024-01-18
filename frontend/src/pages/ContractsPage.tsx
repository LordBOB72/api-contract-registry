import { useState } from 'react'
import { useContracts, useCreateContract } from '../hooks/useContracts'
import { ContractPanel } from '../components/ContractPanel'
import { formatDistanceToNow } from 'date-fns'
import type { Contract } from '../types'

export function ContractsPage() {
  const { data: contracts = [], isLoading } = useContracts()
  const create = useCreateContract()
  const [selected, setSelected] = useState<Contract | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ name: '', team: '', contractType: 'openapi' as const })
  const [err, setErr] = useState<string | null>(null)

  async function submit() {
    setErr(null)
    try {
      await create.mutateAsync(form)
      setShowCreate(false)
      setForm({ name: '', team: '', contractType: 'openapi' })
    } catch (e) { setErr(String(e)) }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Contract Registry</h1>
        <button onClick={() => setShowCreate(!showCreate)}
          className="text-sm px-3 py-1.5 bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 rounded hover:bg-cyan-500/30 transition-colors">
          + Register contract
        </button>
      </div>

      {showCreate && (
        <div className="bg-surface-1 border border-surface-3 rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-medium text-gray-400">Register new contract</h2>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Name', key: 'name', placeholder: 'payment-service-api' },
              { label: 'Team', key: 'team', placeholder: 'billing' },
            ].map(({ label, key, placeholder }) => (
              <div key={key}>
                <label className="block text-xs text-gray-500 mb-1">{label}</label>
                <input value={form[key as keyof typeof form]}
                  onChange={e => setForm({ ...form, [key]: e.target.value })}
                  placeholder={placeholder}
                  className="w-full bg-surface-0 border border-surface-3 rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-cyan-500" />
              </div>
            ))}
            <div>
              <label className="block text-xs text-gray-500 mb-1">Type</label>
              <select value={form.contractType}
                onChange={e => setForm({ ...form, contractType: e.target.value as 'openapi' | 'asyncapi' })}
                className="w-full bg-surface-0 border border-surface-3 rounded px-3 py-2 text-sm focus:outline-none focus:border-cyan-500">
                <option value="openapi">OpenAPI</option>
                <option value="asyncapi">AsyncAPI</option>
              </select>
            </div>
          </div>
          {err && <p className="text-xs text-red-400 font-mono">{err}</p>}
          <div className="flex gap-3">
            <button onClick={submit} disabled={create.isPending || !form.name}
              className="text-sm px-4 py-1.5 bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 rounded hover:bg-cyan-500/30 disabled:opacity-50">
              {create.isPending ? 'Registering…' : 'Register'}
            </button>
            <button onClick={() => setShowCreate(false)} className="text-sm text-gray-500 hover:text-white px-3">Cancel</button>
          </div>
        </div>
      )}

      <div className="grid gap-3">
        {isLoading && <p className="text-sm text-gray-500 font-mono animate-pulse">Loading…</p>}
        {contracts.map(c => (
          <div key={c._id} onClick={() => setSelected(c)}
            className="group bg-surface-1 border border-surface-3 hover:border-cyan-500/40 rounded-lg px-5 py-4 flex items-center justify-between cursor-pointer transition-colors">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <span className="font-mono text-cyan-400 font-medium group-hover:text-cyan-300">{c.name}</span>
                <span className="text-xs px-1.5 py-0.5 rounded bg-surface-3 text-gray-400 font-mono uppercase">{c.contractType}</span>
                <span className="text-xs font-mono text-gray-500">v{c.latestVersion}</span>
              </div>
              <p className="text-xs text-gray-500">Team: {c.team}</p>
            </div>
            <div className="text-xs text-gray-600">
              updated {formatDistanceToNow(new Date(c.updatedAt), { addSuffix: true })}
            </div>
          </div>
        ))}
        {!isLoading && contracts.length === 0 && (
          <p className="text-sm text-gray-500 font-mono py-8 text-center">No contracts registered.</p>
        )}
      </div>

      {selected && <ContractPanel contract={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
