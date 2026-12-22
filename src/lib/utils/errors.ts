import {isNil} from 'lodash-es'
import {MessageParts} from './types/message-parts.model'

// The body may list the individual errors under the headline: plain strings, or objects carrying a message
const addBodyMessages = (body: unknown, errorMessages: Set<string>) => {
  if (!Array.isArray(body)) {
    return
  }
  body.forEach(bodyEntry => {
    if (typeof bodyEntry === 'string') {
      errorMessages.add(bodyEntry)
    } else if (typeof bodyEntry?.message === 'string') {
      errorMessages.add(bodyEntry.message)
    }
  })
}

export const parseError = (errorObj: any): string[] => {
  if (isNil(errorObj) || isNil(errorObj.error)) {
    return ['Unknown Error, Contact Admin']
  }
  const errorMessages = new Set<string>()
  if (typeof errorObj.error === 'string') {
    errorMessages.add(errorObj.error)
  }
  if (errorObj.error instanceof Array) {
    errorObj.error.forEach((errMsg: string) => errorMessages.add(errMsg))
  }

  if (typeof errorObj.error === 'object' && 'message' in errorObj.error) {
    errorMessages.add(errorObj.error['message'])
    addBodyMessages(errorObj.error['body'], errorMessages)
  } else if ('message' in errorObj) {
    errorMessages.add(errorObj['message'])
  }

  return Array.from(errorMessages)
}

export const parseMessageParts = (errorObj: any): MessageParts | undefined =>
  errorObj?.error?.messageParts ?? undefined
