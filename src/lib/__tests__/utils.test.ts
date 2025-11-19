import { cn } from '../utils'

describe('Utils', () => {
  describe('cn', () => {
    it('merges class names correctly', () => {
      const result = cn('class1', 'class2', 'class3')
      expect(result).toBe('class1 class2 class3')
    })

    it('handles empty strings', () => {
      const result = cn('class1', '', 'class2')
      expect(result).toBe('class1 class2')
    })

    it('handles undefined values', () => {
      const result = cn('class1', undefined, 'class2')
      expect(result).toBe('class1 class2')
    })

    it('handles null values', () => {
      const result = cn('class1', null, 'class2')
      expect(result).toBe('class1 class2')
    })

    it('handles boolean values', () => {
      const result = cn('class1', true && 'class2', false && 'class3')
      expect(result).toBe('class1 class2')
    })

    it('handles conditional class names', () => {
      const condition = true
      const result = cn('base-class', condition && 'conditional-class')
      expect(result).toBe('base-class conditional-class')
    })

    it('handles complex conditional logic', () => {
      const isActive = true
      const isDisabled = false
      const result = cn(
        'base-class',
        isActive && 'active-class',
        isDisabled && 'disabled-class',
        'always-present'
      )
      expect(result).toBe('base-class active-class always-present')
    })

    it('returns empty string for no arguments', () => {
      const result = cn()
      expect(result).toBe('')
    })

    it('returns empty string for empty arguments', () => {
      const result = cn('', '', undefined, null)
      expect(result).toBe('')
    })

    it('handles numbers by converting to string', () => {
      const result = cn('class', 123)
      expect(result).toBe('class 123')
    })

    it('handles arrays of class names', () => {
      const result = cn('class1', ['class2', 'class3'], 'class4')
      expect(result).toBe('class1 class2 class3 class4')
    })
  })
})