import { Contract, ContractVersion, Subscription } from '../models/index.js'
import { diffSpecs, bumpVersion } from './differ.js'
import { publishContractEvent } from '../db/kafka.js'
import type { FastifyInstance } from 'fastify'

export async function contractsRoutes(app: FastifyInstance) {
  app.get('/contracts', async () => {
    return Contract.find().sort({ updatedAt: -1 })
  })

  app.get('/contracts/:id', async (req, reply) => {
    const c = await Contract.findById((req.params as { id: string }).id)
    if (!c) return reply.status(404).send({ error: 'not found' })
    return c
  })

  app.post('/contracts', async (req, reply) => {
    const body = req.body as {
      name: string; team: string; contractType: 'openapi' | 'asyncapi'
    }
    const c = await Contract.create(body)
    return reply.status(201).send(c)
  })

  // publish a new version of a contract
  app.post('/contracts/:id/versions', async (req, reply) => {
    const { id } = req.params as { id: string }
    const body = req.body as { spec: string; publishedBy: string; version?: string }

    const contract = await Contract.findById(id)
    if (!contract) return reply.status(404).send({ error: 'contract not found' })

    // get previous version spec for diffing
    const prevVersion = await ContractVersion
      .findOne({ contractId: id })
      .sort({ publishedAt: -1 })

    let diff = { breakingChanges: [] as string[], minorChanges: [] as string[], patchChanges: [] as string[], suggestedBump: 'minor' as const }
    if (prevVersion) {
      diff = diffSpecs(prevVersion.spec, body.spec, contract.latestVersion)
    }

    const newVersion = body.version ?? bumpVersion(contract.latestVersion, diff.suggestedBump)

    const changelog = [
      ...diff.breakingChanges.map(c => `💥 ${c}`),
      ...diff.minorChanges.map(c => `✨ ${c}`),
      ...diff.patchChanges.map(c => `🔧 ${c}`),
    ].join('\n') || 'No detected changes'

    const v = await ContractVersion.create({
      contractId:      id,
      version:         newVersion,
      spec:            body.spec,
      publishedBy:     body.publishedBy,
      breakingChanges: diff.breakingChanges,
      changelog,
    })

    contract.latestVersion = newVersion
    await contract.save()

    // notify via Kafka — subscribers will be notified by a consumer (or polling)
    await publishContractEvent({
      type: diff.breakingChanges.length > 0 ? 'contract.breaking_change' : 'contract.published',
      contractId:     id,
      contractName:   contract.name,
      version:        newVersion,
      breakingChanges: diff.breakingChanges,
    })

    return reply.status(201).send(v)
  })

  app.get('/contracts/:id/versions', async (req) => {
    return ContractVersion
      .find({ contractId: (req.params as { id: string }).id })
      .sort({ publishedAt: -1 })
      .select('-spec') // don't send full spec in list
  })

  app.get('/contracts/:id/versions/:version', async (req, reply) => {
    const { id, version } = req.params as { id: string; version: string }
    const v = await ContractVersion.findOne({ contractId: id, version })
    if (!v) return reply.status(404).send({ error: 'not found' })
    return v
  })

  app.get('/contracts/:id/diff', async (req, reply) => {
    const { id } = req.params as { id: string }
    const { from, to } = req.query as { from: string; to: string }
    const [vFrom, vTo] = await Promise.all([
      ContractVersion.findOne({ contractId: id, version: from }),
      ContractVersion.findOne({ contractId: id, version: to }),
    ])
    if (!vFrom || !vTo) return reply.status(404).send({ error: 'version not found' })
    const contract = await Contract.findById(id)
    const diff = diffSpecs(vFrom.spec, vTo.spec, vFrom.version)
    return { from, to, contract: contract?.name, ...diff }
  })
}

export async function subscriptionRoutes(app: FastifyInstance) {
  app.get('/contracts/:id/subscriptions', async (req) => {
    return Subscription.find({ contractId: (req.params as { id: string }).id })
  })

  app.post('/contracts/:id/subscriptions', async (req, reply) => {
    const { id } = req.params as { id: string }
    const body = req.body as {
      subscriberEmail: string; subscriberTeam: string
      notifyOnBreaking?: boolean; notifyOnMinor?: boolean
    }
    const sub = await Subscription.create({ contractId: id, ...body })
    return reply.status(201).send(sub)
  })

  app.delete('/contracts/:id/subscriptions/:subId', async (req, reply) => {
    const { subId } = req.params as { subId: string }
    await Subscription.findByIdAndDelete(subId)
    return reply.status(204).send()
  })
}
