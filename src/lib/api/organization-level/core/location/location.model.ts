import {EntityId} from '@ngrx/signals/entities'
import {BaseModel} from '../../../util/base-api/base.model'
import {Module} from '../../../platform-level/organization/module.enum'
import {LocationType} from './location-type.enum'

export interface Location extends BaseModel {
	createdBy?: string
	createdOn?: string
	usageCount?: number
	organizationId?: EntityId
	locationType?: LocationType
	modules?: Module[]
	name?: string
	description?: string
}
