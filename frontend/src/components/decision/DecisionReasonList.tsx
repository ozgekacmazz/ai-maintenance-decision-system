import type { BakimKarariSnapshotInfo, KararGerekcesi } from '../../types/tahminler'

interface Props {
  gerekceler: KararGerekcesi[]
  riskOrani: number
  kritiklik: number
  karar: BakimKarariSnapshotInfo
}

function aciklama(g: KararGerekcesi, risk: number, kritiklik: number, karar: BakimKarariSnapshotInfo) {
  const puan = g.puan_etkisi === null ? '' : ` teknik aciliyete ${g.puan_etkisi >= 0 ? '+' : ''}${g.puan_etkisi.toLocaleString('tr-TR')} puan yansıttı.`
  if (g.kod === 'MODEL_RISKI' || g.kod === 'RISK_HIGH') return `Model riski %${(risk * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} olduğu için${puan}`
  if (g.kod === 'MAKINE_KRITIKLIGI') return `Makine kritiklik seviyesi ${kritiklik}/5 olduğu için${puan}`
  if (g.kod === 'RISK_ESIGI_ASILDI') return `Binary risk eşiği aşıldığı için${puan}`
  if (g.kod === 'GUVENILIR_FIZIKSEL_TIP') return `${karar.ana_ariza_tipi ?? 'Fiziksel arıza tipi'} güvenilir aday olarak belirlendi ve${puan}`
  if (g.kod === 'TEDARIK_RISKI') return `Tedarik riski ${karar.tedarik_riski_skoru.toLocaleString('tr-TR')}/100 olduğu için stok ve tedarik bağlamı genel önceliği etkiledi.`
  return g.mesaj
}

export function DecisionReasonList(props: Props) {
  return (
    <div>
      <h4>En güçlü karar gerekçeleri</h4>
      <ul className="karar-gerekce-listesi">
        {props.gerekceler
          .filter((gerekce, index, tumu) => tumu.findIndex((aday) => aday.kod === gerekce.kod) === index)
          .slice(0, 5)
          .map((g, index) => (
          <li key={`${g.kod}-${index}`}>
            <span>{aciklama(g, props.riskOrani, props.kritiklik, props.karar)}</span>
            {g.puan_etkisi !== null && <strong className="katki-rozeti">{g.puan_etkisi >= 0 ? '+' : ''}{g.puan_etkisi.toLocaleString('tr-TR')}</strong>}
          </li>
        ))}
      </ul>
    </div>
  )
}
