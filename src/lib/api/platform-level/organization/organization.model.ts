import {BaseModel} from '../../util/base-api/base.model'
import {SignupTemplate} from './signup-template.enum'

export interface Organization extends BaseModel {
	createdBy?: string
	createdOn?: number
	name?: string
	description?: string
	subdomain?: string
  passCode?: string
  signupTemplate?: SignupTemplate | null
}
