export enum MessageBlockType {
  TEXT = 'TEXT',
  LIST = 'LIST'
}

export enum MessagePartModifier {
  BOLD = 'BOLD',
  ITALICS = 'ITALICS',
  ERROR = 'ERROR',
  SHORT_DATE = 'SHORT_DATE',
  MEDIUM_DATE = 'MEDIUM_DATE',
  LONG_DATE = 'LONG_DATE',
  FULL_DATE = 'FULL_DATE'
}

export interface MessagePart {
  message: string
  modifiers: MessagePartModifier[]
}

export interface MessageBlock {
  type: MessageBlockType
  parts: MessagePart[]
  heading?: string
}

export interface MessageGroup {
  blocks: MessageBlock[]
}

export interface MessageParts {
  groups: MessageGroup[]
}
