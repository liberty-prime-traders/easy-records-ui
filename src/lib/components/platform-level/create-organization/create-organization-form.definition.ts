import {pattern, required, schema} from '@angular/forms/signals'
import {Organization} from '../../../api/platform-level/organization/organization.model'
import {Patterns} from '../../../utils/patterns'
import {OrganizationBusinessType} from '../../../api/platform-level/organization/organization-business-type.enum'

export namespace CreateOrganizationFormDefinition {
  export interface CreateOrganizationFormModel {
    name: string
    description: string
    subdomain: string
    passCode: string
    businessType: OrganizationBusinessType
  }

  export const fieldMap = new Map<keyof CreateOrganizationFormModel, string>([
    ['name', 'Name'],
    ['description', 'Description'],
    ['subdomain', 'Domain'],
    ['passCode', 'Pass Code'],
    ['businessType', 'Organization type'],
  ])

  export const defaultFormModel: CreateOrganizationFormModel = {
    name: '',
    description: '',
    subdomain: '',
    passCode: '',
    businessType: OrganizationBusinessType.RETAIL,
  }

  export const formSchema = schema<CreateOrganizationFormModel>((path) => {
    required(path.name)
    required(path.subdomain)
    required(path.passCode)
    pattern(path.passCode, Patterns.UUID, {message: 'Pass Code must be a valid UUID'})
  })

  export const convertToBackendModel = (formValue: CreateOrganizationFormModel): Partial<Organization> => ({
    name: formValue.name,
    description: formValue.description,
    subdomain: formValue.subdomain,
    passCode: formValue.passCode,
    businessType: formValue.businessType,
  })
}
