import {PluralPipe} from './plural.pipe'

describe('PluralPipe', () => {
  const pipe = new PluralPipe()

  it('renders the singular noun for 1', () => {
    expect(pipe.transform(1, 'line')).toBe('1 line')
  })

  it('renders the plural noun for 0 and other counts', () => {
    expect(pipe.transform(0, 'line')).toBe('0 lines')
    expect(pipe.transform(4, 'line')).toBe('4 lines')
  })

  it('uses an explicit plural when provided', () => {
    expect(pipe.transform(2, 'child', 'children')).toBe('2 children')
  })

  it('renders nothing for nullish values', () => {
    expect(pipe.transform(null, 'line')).toBe('')
    expect(pipe.transform(undefined, 'line')).toBe('')
  })
})
