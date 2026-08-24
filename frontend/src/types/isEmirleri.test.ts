import { describe, expect, it } from 'vitest'
import { isEmriOlayMetni } from './isEmirleri'

describe('isEmriOlayMetni', () => {
  it('backend olay kodlarını kullanıcı dostu Türkçe metne çevirir', () => {
    expect(isEmriOlayMetni('ONCELIK_OVERRIDE_EDILDI')).toBe('Genel bakım önceliği admin tarafından değiştirildi')
    expect(isEmriOlayMetni('BEKLEMEYE_ALINDI')).toBe('İş emri beklemeye alındı')
    expect(isEmriOlayMetni('BILINMEYEN_OLAY')).toBe('Bilinmeyen Olay')
  })
})
