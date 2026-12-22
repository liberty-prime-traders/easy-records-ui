import {BaseModel} from '../../util/base-api/base.model'


export interface JurisdictionType extends BaseModel {
  name?: string
  code?: string
  description?: string
  createdOn?: string
}
