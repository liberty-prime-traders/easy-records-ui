import {computed, Injectable} from '@angular/core'
import {LibertyCollections} from '../../../../utils/collections'
import {ContactType} from './contact-type.enum'
import {BaseService} from '../../../util/base-api/base.service'
import {Contact} from './contact.model'
import {ContactStore} from './contact.store'

@Injectable({providedIn: 'root'})
export class ContactService extends BaseService<Contact> {

  readonly suppliers = computed(() =>
    this.selectAll().filter(contact => contact.contactTypes.includes(ContactType.SUPPLIER))
  )

  readonly lenders = computed(() =>
    this.selectAll().filter(contact => contact.contactTypes.includes(ContactType.LENDER))
  )

  readonly customers = computed(() =>
    this.selectAll().filter(contact => contact.contactTypes.includes(ContactType.CUSTOMER))
  )

  constructor(protected override readonly store: ContactStore) {
    super(store)
  }

  override sortBy(entityA: Contact, entityB: Contact): number {
    const nameA = entityA.fullName ?? ''
    const nameB = entityB.fullName ?? ''
    return LibertyCollections.NATURAL_SORT.compare(nameA, nameB)
  }
}
