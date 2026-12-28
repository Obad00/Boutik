import { expect, it } from 'vitest'
import { activationMessage } from './activationMessage'

it('contient le lien, les deux codes et la validité, sans secret ni PIN', () => {
  const text = activationMessage({
    origin: 'https://etal.example',
    shopName: 'Chez Test',
    shopCode: 'CHEZTEST',
    activationCode: 'K7PM-4RTX',
    expiresAt: new Date(2026, 11, 29, 14, 5).toISOString(),
  })
  expect(text).toContain('https://etal.example/activer')
  expect(text).toContain('Code boutique : CHEZTEST')
  expect(text).toContain("Code d'activation : K7PM-4RTX")
  expect(text).toMatch(/mardi 29 décembre.*14:05/)
  // Aucun autre nombre de 4 ou 6 chiffres : ni secret, ni PIN.
  expect(text.replace('K7PM-4RTX', '').match(/\b\d{4,6}\b/g)).toBeNull()
})
