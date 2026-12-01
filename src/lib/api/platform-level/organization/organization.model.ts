import {BaseModel} from '../../util/base-api/base.model'
import {Module} from './module.enum'

export interface Organization extends BaseModel {
	createdBy?: string
	createdOn?: number
	name?: string
	description?: string
	subdomain?: string
  passCode?: string
	modules?: Module[]
}
