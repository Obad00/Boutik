import { describe, expect, it } from 'vitest'
import { checkPin, checkSecret } from './secretRules'
import { whenLabel } from './security'

describe('règles du code secret et du PIN', () => {
  it.each(['123456', '000000', '654321', '121212', '123123', '789012'])('refuse le secret facile %s', (secret) => {
    expect(checkSecret(secret)).toContain('trop facile')
  })

  it.each(['1234', '0000', '9876', '7890', '4545'])('refuse le PIN facile %s', (pin) => {
    expect(checkPin(pin)).toContain('trop facile')
  })

  it('refuse un PIN contenu dans le secret', () => {
    expect(checkPin('8291', '582914')).toBe('Le code PIN ne doit pas se trouver dans le code secret.')
    expect(checkPin('7306', '582914')).toBeNull()
    expect(checkSecret('582914')).toBeNull()
  })
})

it('dit quand un téléphone a servi, en mots simples', () => {
  const now = new Date(2026, 11, 28, 18, 0)
  expect(whenLabel(new Date(2026, 11, 28, 14, 5).toISOString(), now)).toBe("Aujourd'hui à 14:05")
  expect(whenLabel(new Date(2026, 11, 27, 23, 50).toISOString(), now)).toBe('Hier à 23:50')
  expect(whenLabel(new Date(2026, 11, 12, 9, 30).toISOString(), now)).toBe('12 déc. à 09:30')
})
