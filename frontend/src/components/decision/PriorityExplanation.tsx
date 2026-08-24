import type { BakimKarariSnapshotInfo } from '../../types/tahminler'

interface Props {
  riskOrani: number
  kritiklik: number
  karar: BakimKarariSnapshotInfo
}

const bantlar: Record<number, string> = {
  1: '0–2',
  2: '>2–4',
  3: '>4–6',
  4: '>6–8',
  5: '>8–10',
}

export function PriorityExplanation({ riskOrani, kritiklik, karar }: Props) {
  if (
    karar.genel_oncelik === null ||
    karar.stok_katsayisi === null ||
    karar.ham_genel_oncelik === null ||
    karar.genel_oncelik_formul_surumu === null
  ) {
    return (
      <section className="oncelik-aciklama" aria-labelledby="oncelik-aciklama-baslik">
        <h4 id="oncelik-aciklama-baslik">Öncelik nasıl hesaplandı?</h4>
        <p className="aciklama">Bu eski kayıtta canonical Genel Bakım Önceliği snapshot’ı bulunmuyor. Geçmiş kayıt değiştirilmeden legacy karar bilgisi teknik detaylarda korunur.</p>
      </section>
    )
  }

  return (
    <section className="oncelik-aciklama" aria-labelledby="oncelik-aciklama-baslik">
      <h4 id="oncelik-aciklama-baslik">Öncelik nasıl hesaplandı?</h4>
      <dl className="oncelik-adimlari">
        <div><dt>1. Model Riski</dt><dd>%{(riskOrani * 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 })}<small>Sensör değerlerinden model tarafından üretilen risk skoru</small></dd></div>
        <div><dt>2. Makine Kritiklik</dt><dd>{kritiklik} / 5<small>Değerlendirme anındaki makine kritiklik snapshot’ı</small></dd></div>
        <div><dt>3. Tedarik Riski</dt><dd>{karar.tedarik_riski_skoru.toLocaleString('tr-TR')} / 100<small>Operasyonel parçaların stok ve tedarik durumundan hesaplanır</small></dd></div>
        <div><dt>4. Stok Katsayısı</dt><dd>{karar.stok_katsayisi}<small>1 + (Tedarik Riski / 100)</small></dd></div>
      </dl>
      <div className="oncelik-formul">
        <span>Risk × Makine Kritiklik × Stok Katsayısı</span>
        <strong>Ham Genel Öncelik: {karar.ham_genel_oncelik}</strong>
        <small>Hesap backend snapshot’ındaki yüksek hassasiyetli değerlerle yapılmıştır.</small>
      </div>
      <div className="oncelik-sonuc">
        <span>{bantlar[karar.genel_oncelik]} aralığında</span>
        <strong>Genel Bakım Önceliği {karar.genel_oncelik}/5</strong>
      </div>
    </section>
  )
}
