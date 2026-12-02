import {pattern, required, schema} from '@angular/forms/signals'
import {Organization} from '../../../api/platform-level/organization/organization.model'
import {SignupTemplate} from '../../../api/platform-level/organization/signup-template.enum'
import {Patterns} from '../../../utils/patterns'

export namespace CreateOrganizationFormDefinition {
  export interface CreateOrganizationFormModel {
    name: string
    description: string
    subdomain: string
    passCode: string
    signupTemplate: SignupTemplate | null
  }

  export const fieldMap = new Map<keyof CreateOrganizationFormModel, string>([
    ['name', 'Name'],
    ['description', 'Description'],
    ['subdomain', 'Domain'],
    ['passCode', 'Pass Code'],
    ['signupTemplate', 'Kind of business'],
  ])

  export const signupTemplateDescriptions: Record<string, string> = {
    [SignupTemplate.RETAIL_SHOP]: 'Sell products and keep track of stock, purchases and suppliers.',
    [SignupTemplate.RENTAL_PROPERTY]: 'Manage rental properties alongside your accounts.',
  }

  export const defaultFormModel: CreateOrganizationFormModel = {
    name: '',
    description: '',
    subdomain: '',
    passCode: '',
    signupTemplate: null,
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
    signupTemplate: formValue.signupTemplate,
  })
}
