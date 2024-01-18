import { useState } from 'react'
import { useVersions, usePublishVersion, useSubscribe, useUnsubscribe, useSubscriptions, useDiff } from '../hooks/useContracts'
import type { Contract } from '../types'
import { formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'

interface Props {
  contract: Contract
  onClose: () => void
}

export function ContractPanel({ contract, onClose }: Props) {
  const { data: versions = [] } = useVersions(contract._id)
  const { data: subscriptions = [] } = useSubscriptions(contract._id)
  const publish = usePublishVersion(contract._id)
  const subscribe = useSubscribe(contract._id)
  const unsubscribe = useUnsubscribe(contract._id)
  const [tab, setTab] = useState<'versions' | 'publish' | 'diff' | 'subscribers'>('versions')
  const [spec, setSpec] = useState('')
  const [publishedBy, setPublishedBy] = useState('')
  const [diffFrom, setDiffFrom] = useState('')
  const [diffTo, setDiffTo] = useState('')
  const [subEmail, setSubEmail] = useState('')
  const [subTeam, setSubTeam] = useState('')
  const [publishErr, setPublishErr] = useState<string | null>(null)

  const { data: diffResult } = useDiff(
    contract._id,
    diffFrom || null,
    diffTo || null
  )

  async function handlePublish() {
    setPublishErr(null)
    try {
      await publish.mutateAsync({ spec, publishedBy })
      setSpec(''); setPublishedBy('')
    } catch (e) { setPublishErr(String(e)) }
  }

  return (
    <div className="fixed inset-0 z-40 flex">
      <div className="flex-1 bg-black/50" onClick={onClose} />
      <div className="w-[680px] bg-surface-1 border-l border-surface-3 flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-surface-3 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-cyan-400 font-medium">{contract.name}</span>
              <span className="text-xs px-1.5 py-0.5 rounded bg-surface-3 text-gray-400 font-mono uppercase">{contract.contractType}</span>
              <span className="text-xs font-mono text-gray-500">v{contract.latestVersion}</span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">Team: {contract.team}</p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white text-lg">✕</button>
        </div>

        {/* tabs */}
        <div className="flex border-b border-surface-3">
          {(['versions', 'publish', 'diff', 'subscribers'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={clsx('px-4 py-2.5 text-xs font-mono capitalize transition-colors',
                tab === t ? 'text-white border-b-2 border-cyan-400' : 'text-gray-500 hover:text-gray-300')}>
              {t}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">

          {tab === 'versions' && (
            <div className="space-y-3">
              {versions.map(v => (
                <div key={v._id} className={clsx('rounded-lg border p-4 space-y-2',
                  v.breakingChanges.length > 0 ? 'border-red-500/40 bg-red-500/5' : 'border-surface-3 bg-surface-2')}>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm text-cyan-400">v{v.version}</span>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span>by {v.publishedBy}</span>
                      <span>{formatDistanceToNow(new Date(v.publishedAt), { addSuffix: true })}</span>
                    </div>
                  </div>
                  {v.breakingChanges.length > 0 && (
                    <div className="space-y-1">
                      {v.breakingChanges.map((bc, i) => (
                        <p key={i} className="text-xs text-red-400 font-mono">💥 {bc}</p>
                      ))}
                    </div>
                  )}
                  {v.changelog && (
                    <pre className="text-xs text-gray-400 whitespace-pre-wrap">{v.changelog}</pre>
                  )}
                </div>
              ))}
              {versions.length === 0 && <p className="text-sm text-gray-500 font-mono">No versions published yet.</p>}
            </div>
          )}

          {tab === 'publish' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Published by</label>
                <input value={publishedBy} onChange={e => setPublishedBy(e.target.value)}
                  placeholder="alice@example.com"
                  className="w-full bg-surface-0 border border-surface-3 rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-cyan-500" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">OpenAPI / AsyncAPI spec (YAML or JSON)</label>
                <textarea value={spec} onChange={e => setSpec(e.target.value)} rows={18}
                  placeholder="openapi: '3.0.0'&#10;info:&#10;  title: My API&#10;  version: '1.0.0'&#10;paths: {}"
                  className="w-full bg-surface-0 border border-surface-3 rounded px-3 py-2 text-xs font-mono focus:outline-none focus:border-cyan-500 resize-none" />
              </div>
              {publishErr && <p className="text-xs text-red-400 font-mono">{publishErr}</p>}
              <button onClick={handlePublish} disabled={publish.isPending || !spec || !publishedBy}
                className="px-4 py-2 bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 rounded text-sm hover:bg-cyan-500/30 disabled:opacity-50">
                {publish.isPending ? 'Publishing…' : 'Publish version'}
              </button>
            </div>
          )}

          {tab === 'diff' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">From version</label>
                  <select value={diffFrom} onChange={e => setDiffFrom(e.target.value)}
                    className="w-full bg-surface-0 border border-surface-3 rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-cyan-500">
                    <option value="">Select…</option>
                    {versions.map(v => <option key={v._id} value={v.version}>v{v.version}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">To version</label>
                  <select value={diffTo} onChange={e => setDiffTo(e.target.value)}
                    className="w-full bg-surface-0 border border-surface-3 rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-cyan-500">
                    <option value="">Select…</option>
                    {versions.map(v => <option key={v._id} value={v.version}>v{v.version}</option>)}
                  </select>
                </div>
              </div>

              {diffResult && (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-300">Suggested bump:</span>
                    <span className={clsx('text-xs font-mono px-2 py-0.5 rounded border',
                      diffResult.suggestedBump === 'major' ? 'bg-red-500/20 text-red-400 border-red-500/40' :
                      diffResult.suggestedBump === 'minor' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40' :
                      'bg-green-500/20 text-green-400 border-green-500/40')}>
                      {diffResult.suggestedBump.toUpperCase()}
                    </span>
                  </div>
                  {diffResult.breakingChanges.map((c, i) => (
                    <p key={i} className="text-xs text-red-400 font-mono">💥 {c}</p>
                  ))}
                  {diffResult.minorChanges.map((c, i) => (
                    <p key={i} className="text-xs text-yellow-400 font-mono">✨ {c}</p>
                  ))}
                  {diffResult.patchChanges.map((c, i) => (
                    <p key={i} className="text-xs text-green-400 font-mono">🔧 {c}</p>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'subscribers' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Email</label>
                  <input value={subEmail} onChange={e => setSubEmail(e.target.value)}
                    placeholder="team@example.com"
                    className="w-full bg-surface-0 border border-surface-3 rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-cyan-500" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Team</label>
                  <input value={subTeam} onChange={e => setSubTeam(e.target.value)}
                    placeholder="platform"
                    className="w-full bg-surface-0 border border-surface-3 rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-cyan-500" />
                </div>
              </div>
              <button
                onClick={() => subscribe.mutate({ subscriberEmail: subEmail, subscriberTeam: subTeam })}
                disabled={subscribe.isPending || !subEmail || !subTeam}
                className="px-4 py-1.5 bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 rounded text-sm hover:bg-cyan-500/30 disabled:opacity-50">
                Subscribe
              </button>
              <div className="space-y-2 mt-4">
                {subscriptions.map(s => (
                  <div key={s._id} className="flex items-center justify-between bg-surface-2 border border-surface-3 rounded px-3 py-2">
                    <div>
                      <p className="text-sm font-mono text-gray-300">{s.subscriberEmail}</p>
                      <p className="text-xs text-gray-500">{s.subscriberTeam}</p>
                    </div>
                    <button onClick={() => unsubscribe.mutate(s._id)}
                      className="text-xs text-gray-600 hover:text-red-400 transition-colors">Remove</button>
                  </div>
                ))}
                {subscriptions.length === 0 && <p className="text-sm text-gray-500 font-mono">No subscribers.</p>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
