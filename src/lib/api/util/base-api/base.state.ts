import {MessageParts} from '../../../utils/types/message-parts.model'
import {ProcessingStatus} from '../../../utils/types/processing-status.enum'

export interface BaseState {
  processingStatus: ProcessingStatus
  failureMessages: string[]
  errorMessageParts: MessageParts | undefined
  loading: boolean
  hasCache: boolean
}

export const createInitialState = (): BaseState => ({
  processingStatus: ProcessingStatus.IDLE,
  loading: false,
  failureMessages: [],
  errorMessageParts: undefined,
  hasCache: false
})
