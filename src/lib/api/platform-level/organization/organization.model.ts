import {BaseModel} from '../../util/base-api/base.model'
import {OrganizationBusinessType} from './organization-business-type.enum'

export interface Organization extends BaseModel {
  createdBy?: string
  createdOn?: number
  name?: string
  description?: string
  subdomain?: string
  passCode?: string
  businessType: OrganizationBusinessType
}
