import semver from 'semver'
import YAML from 'yaml'

export interface DiffResult {
  breakingChanges: string[]
  minorChanges: string[]
  patchChanges: string[]
  suggestedBump: 'major' | 'minor' | 'patch'
}

/**
 * Compares two OpenAPI specs and returns a structured diff.
 * Uses structural comparison — for a full spec diff in prod
 * you'd plug in openapi-diff or oasdiff here.
 */
export function diffSpecs(
  specBefore: string,
  specAfter: string,
  currentVersion: string
): DiffResult {
  const before = parseSpec(specBefore)
  const after  = parseSpec(specAfter)

  const breaking: string[]  = []
  const minor: string[]     = []
  const patch: string[]     = []

  const pathsBefore = Object.keys(before?.paths ?? {})
  const pathsAfter  = Object.keys(after?.paths ?? {})

  // removed paths = breaking
  for (const p of pathsBefore) {
    if (!pathsAfter.includes(p)) {
      breaking.push(`Removed path: ${p}`)
    }
  }

  // added paths = minor
  for (const p of pathsAfter) {
    if (!pathsBefore.includes(p)) {
      minor.push(`Added path: ${p}`)
    }
  }

  // check for removed methods on existing paths
  for (const path of pathsBefore) {
    if (!after?.paths?.[path]) continue
    const methodsBefore = Object.keys(before.paths[path])
    const methodsAfter  = Object.keys(after.paths[path])
    for (const m of methodsBefore) {
      if (!methodsAfter.includes(m)) {
        breaking.push(`Removed method: ${m.toUpperCase()} ${path}`)
      }
    }
  }

  // check schema changes on info.version
  if (before?.info?.version !== after?.info?.version) {
    patch.push(`Version field updated: ${before?.info?.version} → ${after?.info?.version}`)
  }

  const suggestedBump: 'major' | 'minor' | 'patch' =
    breaking.length > 0 ? 'major' :
    minor.length > 0    ? 'minor' : 'patch'

  return { breakingChanges: breaking, minorChanges: minor, patchChanges: patch, suggestedBump }
}

export function bumpVersion(current: string, bump: 'major' | 'minor' | 'patch'): string {
  const next = semver.inc(current, bump)
  return next ?? current
}

function parseSpec(raw: string): Record<string, unknown> {
  try {
    return raw.trimStart().startsWith('{') ? JSON.parse(raw) : YAML.parse(raw)
  } catch {
    return {}
  }
}
