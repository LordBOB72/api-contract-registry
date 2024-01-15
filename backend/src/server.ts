import Fastify from 'fastify'
import cors from '@fastify/cors'
import mongoose from 'mongoose'
import { contractsRoutes, subscriptionRoutes } from './routes/contracts.js'

const app = Fastify({ logger: true })

await app.register(cors, {
  origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  credentials: true,
})

// connect to MongoDB
const mongoUrl = process.env.MONGODB_URL ?? 'mongodb://localhost:27017/contract-registry'
await mongoose.connect(mongoUrl)
app.log.info('mongodb connected')

app.register(contractsRoutes, { prefix: '/api/v1' })
app.register(subscriptionRoutes, { prefix: '/api/v1' })

app.get('/health', async () => ({ ok: true }))

const port = parseInt(process.env.PORT ?? '3002')
await app.listen({ port, host: '0.0.0.0' })
