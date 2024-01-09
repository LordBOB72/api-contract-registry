import mongoose, { Schema, Document } from 'mongoose'

export interface IContract extends Document {
  name: string
  team: string
  contractType: 'openapi' | 'asyncapi'
  latestVersion: string
  createdAt: Date
  updatedAt: Date
}

export interface IContractVersion extends Document {
  contractId: mongoose.Types.ObjectId
  version: string
  spec: string          // raw YAML/JSON
  parsedSpec: object    // parsed for diffing
  publishedBy: string
  publishedAt: Date
  breakingChanges: string[]
  changelog: string
}

export interface ISubscription extends Document {
  contractId: mongoose.Types.ObjectId
  subscriberEmail: string
  subscriberTeam: string
  notifyOnBreaking: boolean
  notifyOnMinor: boolean
  createdAt: Date
}

const ContractSchema = new Schema<IContract>({
  name:           { type: String, required: true, unique: true },
  team:           { type: String, required: true },
  contractType:   { type: String, enum: ['openapi', 'asyncapi'], required: true },
  latestVersion:  { type: String, required: true, default: '0.0.0' },
}, { timestamps: true })

const ContractVersionSchema = new Schema<IContractVersion>({
  contractId:     { type: Schema.Types.ObjectId, ref: 'Contract', required: true },
  version:        { type: String, required: true },
  spec:           { type: String, required: true },
  parsedSpec:     { type: Schema.Types.Mixed },
  publishedBy:    { type: String, required: true },
  publishedAt:    { type: Date, default: Date.now },
  breakingChanges:{ type: [String], default: [] },
  changelog:      { type: String, default: '' },
})

ContractVersionSchema.index({ contractId: 1, version: 1 }, { unique: true })

const SubscriptionSchema = new Schema<ISubscription>({
  contractId:       { type: Schema.Types.ObjectId, ref: 'Contract', required: true },
  subscriberEmail:  { type: String, required: true },
  subscriberTeam:   { type: String, required: true },
  notifyOnBreaking: { type: Boolean, default: true },
  notifyOnMinor:    { type: Boolean, default: false },
  createdAt:        { type: Date, default: Date.now },
})

SubscriptionSchema.index({ contractId: 1, subscriberEmail: 1 }, { unique: true })

export const Contract        = mongoose.model<IContract>('Contract', ContractSchema)
export const ContractVersion = mongoose.model<IContractVersion>('ContractVersion', ContractVersionSchema)
export const Subscription    = mongoose.model<ISubscription>('Subscription', SubscriptionSchema)
