import { Kafka, Producer } from 'kafkajs'

const brokers = (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(',')

const kafka = new Kafka({ clientId: 'contract-registry', brokers })
let producer: Producer | null = null

export async function getProducer(): Promise<Producer> {
  if (!producer) {
    producer = kafka.producer()
    await producer.connect()
  }
  return producer
}

export async function publishContractEvent(event: {
  type: 'contract.published' | 'contract.breaking_change'
  contractId: string
  contractName: string
  version: string
  breakingChanges?: string[]
}) {
  try {
    const p = await getProducer()
    await p.send({
      topic: 'contract-events',
      messages: [{ value: JSON.stringify({ ...event, timestamp: new Date().toISOString() }) }],
    })
  } catch (err) {
    // Kafka is optional — log and continue if not configured
    console.warn('Kafka publish failed (is Kafka running?):', (err as Error).message)
  }
}
