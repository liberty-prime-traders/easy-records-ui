import {Component, computed, OnInit} from '@angular/core'
import {BaseService} from '../../api/util/base-api/base.service'

@Component({selector: 'esr-base-form', template: ''})
export abstract class BaseFormComponent<SERVICE extends BaseService<any, any>> implements OnInit {

  protected abstract readonly apiService: SERVICE

  protected readonly processingStatus = computed(() => this.apiService.selectProcessingStatus())
  protected readonly failureMessages = computed(() => this.apiService.selectFailureMessages())
  protected readonly failureMessageParts = computed(() => this.apiService.selectErrorMessageParts())

  ngOnInit() {
    this.apiService.resetProcessingStatus()
  }
}
