import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  AlertTriangle,
  Cpu,
  PackageCheck,
  PackageX,
  PackageSearch,
  Wrench,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react'
import { tahminKaydiDetayiGetir, tahminReddet } from '../api/tahminler'
import { isEmriOlustur } from '../api/isEmirleri'
import type { TahminKaydiDetay } from '../types/tahminler'
import { isEmriDurumMetni } from '../types/isEmirleri'
import {
  anaAksiyonMetni,
  arizaTipiMetni,
  destekleyiciAksiyonMetni,
  kararGuveniMetni,
  kaynakMetni,
  oncelikSeviyesiMetni,
  sayiFormatla,
  urunTipiMetni,
  yonMetni,
} from '../types/tahminler'
import { ApiHatasi } from '../types/apiHata'
import { GeneralPriorityBadge } from '../components/feedback/GeneralPriorityBadge'
import { MetricCard } from '../components/data-display/MetricCard'
import { useAccessibleDialog } from '../components/accessibility/useAccessibleDialog'
import { LoadingSkeleton } from '../components/feedback/LoadingSkeleton'
import { ErrorState } from '../components/feedback/ErrorState'
import { kelvinToCelsius } from '../utils/temperature'
import { PriorityExplanation } from '../components/decision/PriorityExplanation'
import { DecisionReasonList } from '../components/decision/DecisionReasonList'

export function TahminDetay() {
  const { tahminId } = useParams<{ tahminId: string }>()
  const navigate = useNavigate()

  const [yukleniyor, setYukleniyor] = useState(true)
  const [hata, setHata] = useState<string | null>(null)
  const [durumKodu, setDurumKodu] = useState<number | null>(null)
  const [traceId, setTraceId] = useState<string | null>(null)
  const [kayit, setKayit] = useState<TahminKaydiDetay | null>(null)

  // Akordeon durumları
  const [teknikAcik, setTeknikAcik] = useState(false)
  const [tumModelEtkileri, setTumModelEtkileri] = useState(false)

  // İş Emri Oluşturma State
  const [isEmriModalAcik, setIsEmriModalAcik] = useState(false)
  const [isEmriBaslik, setIsEmriBaslik] = useState('')
  const [isEmriAciklama, setIsEmriAciklama] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState('')
  const [isEmriOlusturuluyor, setIsEmriOlusturuluyor] = useState(false)
  const [isEmriHatasi, setIsEmriHatasi] = useState<string | null>(null)

  const [redModalAcik, setRedModalAcik] = useState(false)
  const [redNedeni, setRedNedeni] = useState('')
  const [reddediliyor, setReddediliyor] = useState(false)
  const [redHatasi, setRedHatasi] = useState<string | null>(null)
  const [redTraceId, setRedTraceId] = useState<string | null>(null)
  const isEmriDialog = useAccessibleDialog(isEmriModalAcik, () => setIsEmriModalAcik(false))
  const redDialog = useAccessibleDialog(redModalAcik, () => setRedModalAcik(false))

  const reddetSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!kayit || reddediliyor) return

    setReddediliyor(true)
    setRedHatasi(null)
    setRedTraceId(null)

    try {
      const guncelKayit = await tahminReddet(kayit.id, redNedeni)
      setKayit(guncelKayit)
      setRedModalAcik(false)
      setRedNedeni('')
    } catch (err) {
      if (err instanceof ApiHatasi) {
        setRedHatasi(err.message)
        setRedTraceId(err.traceId ?? null)
      } else {
        setRedHatasi('Değerlendirme reddedilirken bir hata oluştu.')
      }
    } finally {
      setReddediliyor(false)
    }
  }

  const isEmriSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!kayit || !isEmriBaslik.trim() || !isEmriAciklama.trim()) return

    setIsEmriOlusturuluyor(true)
    setIsEmriHatasi(null)

    try {
      const wo = await isEmriOlustur({
        tahmin_kaydi_id: kayit.id,
        idempotency_key: idempotencyKey,
        baslik: isEmriBaslik,
        aciklama: isEmriAciklama,
      })
      setIsEmriModalAcik(false)
      navigate(`/app/is-emirleri/${wo.id}`)
    } catch (err) {
      if (err instanceof ApiHatasi) {
        setIsEmriHatasi(err.message)
      } else {
        setIsEmriHatasi('İş emri oluşturulurken bir hata oluştu.')
      }
    } finally {
      setIsEmriOlusturuluyor(false)
    }
  }

  const veriGetir = useCallback(async () => {
      if (!tahminId) return
      setYukleniyor(true)
      setHata(null)
      setDurumKodu(null)
      setTraceId(null)

      try {
        const res = await tahminKaydiDetayiGetir(tahminId)
        setKayit(res)
      } catch (err: unknown) {
        if (err instanceof ApiHatasi) {
          setDurumKodu(err.status)
          setHata(err.message)
          setTraceId(err.traceId ?? null)
        } else {
          const genErr = err as { message?: string }
          setHata(genErr.message ?? 'Kayıt detayları yüklenirken bir hata oluştu.')
        }
      } finally {
        setYukleniyor(false)
      }
    }, [tahminId])

  useEffect(() => {
    const timer = window.setTimeout(() => void veriGetir(), 0)
    return () => window.clearTimeout(timer)
  }, [veriGetir])

  if (yukleniyor) {
    return (
      <div className="sayfa-konteyner">
        <LoadingSkeleton adet={8} />
      </div>
    )
  }

  if (hata || !kayit) {
    if (durumKodu === 404) {
      return (
        <div className="sayfa-konteyner">
          <div className="dashboard-panel" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <HelpCircle size={48} color="var(--text-secondary)" style={{ margin: '0 auto 16px auto' }} />
            <h2>Değerlendirme Bulunamadı</h2>
            <p className="aciklama" style={{ marginBottom: '24px' }}>
              Aradığınız {tahminId} numaralı tahmin kaydı sistemde bulunamadı veya silinmiş olabilir.
            </p>
            <button
              type="button"
              className="buton-primer"
              onClick={() => navigate('/app/tahminler')}
            >
              <ArrowLeft size={18} />
              <span>Tahmin Geçmişine Dön</span>
            </button>
          </div>
        </div>
      )
    }

    if (durumKodu === 403) {
      return (
        <div className="sayfa-konteyner">
          <div className="dashboard-panel" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <AlertTriangle size={48} color="var(--status-critical-text)" style={{ margin: '0 auto 16px auto' }} />
            <h2>Erişim Yetkisi Yok</h2>
            <p className="aciklama" style={{ marginBottom: '24px' }}>
              Bu değerlendirme kaydını görüntülemek için gerekli yetkiniz bulunmamaktadır.
            </p>
            <button
              type="button"
              className="buton-primer"
              onClick={() => navigate('/app/tahminler')}
            >
              <ArrowLeft size={18} />
              <span>Tahmin Geçmişine Dön</span>
            </button>
          </div>
        </div>
      )
    }

    return (
      <div className="sayfa-konteyner">
        <ErrorState
          mesaj={hata ?? 'Kayıt detayları yüklenemedi.'}
          traceId={traceId}
          onRetry={() => void veriGetir()}
        />
      </div>
    )
  }

  const { tahmin, makine, sensor_snapshot, bakim_karari } = kayit

  return (
    <div className="sayfa-konteyner">
      {/* Üst Navigasyon ve Başlık */}
      <div className="sayfa-baslik-alani">
        <div>
          <button
            type="button"
            className="buton-sekonder"
            onClick={() => navigate('/app/tahminler')}
            style={{ marginBottom: '12px', padding: '6px 12px', fontSize: '0.85rem' }}
          >
            <ArrowLeft size={16} />
            <span>Tahmin Geçmişine Dön</span>
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <h1 className="sayfa-basligi">{makine.ad}</h1>
            <span className="etiket">{makine.kod}</span>
            <span className="etiket">{kaynakMetni(kayit.kaynak)}</span>
          </div>
          <p className="sayfa-alt-basligi">
            Ölçüm Zamanı: {new Date(kayit.olcum_zamani).toLocaleString('tr-TR')} (Oluşturulma: {new Date(kayit.olusturulma_zamani).toLocaleString('tr-TR')})
          </p>
        </div>
      </div>

      {/* Hero Özet Kartı */}
      <div className="dashboard-grid tahmin-kpi-grid" style={{ marginBottom: '24px' }}>
        <MetricCard
          baslik="Arıza Riski"
          deger={`%${Math.round(tahmin.risk_orani * 100)}`}
          aciklama={tahmin.risk_uyarisi ? 'Risk eşiği aşıldı' : 'Normal (Risk uyarısı yok)'}
          varyant={tahmin.risk_uyarisi ? 'kritik' : 'varsayilan'}
        />

        <MetricCard
          baslik="Genel Bakım Önceliği"
          deger={bakim_karari?.genel_oncelik ? `Öncelik ${bakim_karari.genel_oncelik}/5` : bakim_karari ? oncelikSeviyesiMetni(bakim_karari.oncelik_seviyesi) : 'Belirtilmedi'}
          aciklama={bakim_karari ? anaAksiyonMetni(bakim_karari.ana_aksiyon) : 'Karar henüz üretilmedi'}
          varyant={bakim_karari?.oncelik_seviyesi === 'KRITIK' ? 'kritik' : 'varsayilan'}
        />

        <MetricCard
          baslik="Karar Güveni"
          deger={bakim_karari ? kararGuveniMetni(bakim_karari.karar_guveni) : 'Belirtilmedi'}
          aciklama="Model ve kural motoru tutarlılığı"
          varyant="varsayilan"
        />
      </div>

      {/* Bakım Kararı Özeti */}
      {bakim_karari && (
        <div className="dashboard-panel karar-ana-grid" style={{ marginBottom: '24px' }}>
          <div className="karar-panel-baslik">
            <Wrench size={22} color="var(--primary)" />
            <h3 style={{ margin: 0 }}>Sistem Bakım Kararı</h3>
            <GeneralPriorityBadge genelOncelik={bakim_karari.genel_oncelik} legacyOncelik={bakim_karari.oncelik_seviyesi} />
          </div>

          <section className="karar-kolon" aria-labelledby="neden-baslik">
          <h3 id="neden-baslik">Neden bu öncelik?</h3>
          <PriorityExplanation riskOrani={tahmin.risk_orani} kritiklik={makine.kritiklik_snapshot} karar={bakim_karari} />

          {/* Karar Gerekçeleri */}
          {bakim_karari.gerekceler && bakim_karari.gerekceler.length > 0 && (
            <DecisionReasonList gerekceler={bakim_karari.gerekceler} riskOrani={tahmin.risk_orani} kritiklik={makine.kritiklik_snapshot} karar={bakim_karari} />
          )}
          </section>

          <section className="karar-kolon karar-aksiyon" aria-labelledby="aksiyon-baslik">
          <h3 id="aksiyon-baslik">Ne yapılmalı?</h3>
          <div className="ana-aksiyon"><span>Ana bakım aksiyonu</span><strong>{anaAksiyonMetni(bakim_karari.ana_aksiyon)}</strong></div>

          {/* Destekleyici Aksiyonlar */}
          {bakim_karari.destekleyici_aksiyonlar && bakim_karari.destekleyici_aksiyonlar.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '0.95rem' }}>Önerilen Destekleyici Aksiyonlar</h4>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {bakim_karari.destekleyici_aksiyonlar.map((aksiyon, idx) => (
                  <span key={idx} className="etiket" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                    {destekleyiciAksiyonMetni(aksiyon)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Karar Uyarıları */}
          {bakim_karari.uyarilar && bakim_karari.uyarilar.length > 0 && (
            <div style={{ background: 'var(--status-warning-bg)', border: '1px solid var(--status-warning-border)', borderRadius: '8px', padding: '12px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--status-warning-text)', fontWeight: 600, marginBottom: '6px' }}>
                <AlertTriangle size={18} />
                <span>Sistem Uyarısı</span>
              </div>
              {bakim_karari.uyarilar.map((u, idx) => (
                <p key={idx} style={{ margin: 0, fontSize: '0.875rem', color: 'var(--status-warning-text)' }}>
                  {u.mesaj}
                </p>
              ))}
            </div>
          )}

          <p style={{ margin: '16px 0 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
            Sistem karar desteği sağlar; otomatik makine durdurma komutu üretmez.
          </p>

          {/* Kullanıcı Kararı */}
          <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            {kayit.red_bilgisi ? (
              <div>
                <h4 style={{ margin: '0 0 8px 0' }}>Bu değerlendirme reddedildi</h4>
                <p style={{ margin: '0 0 4px 0' }}>Reddeden: {kayit.red_bilgisi.reddeden}</p>
                <p style={{ margin: '0 0 4px 0' }}>
                  Tarih: {new Date(kayit.red_bilgisi.reddetme_zamani).toLocaleString('tr-TR')}
                </p>
                <p style={{ margin: 0 }}>Neden: {kayit.red_bilgisi.red_nedeni}</p>
              </div>
            ) : kayit.is_emri_bilgisi ? (
              <div>
                <h4 style={{ margin: '0 0 8px 0' }}>Bu bakım kararı onaylandı</h4>
                <p style={{ margin: '0 0 4px 0' }}>
                  İş emri:{' '}
                  <button
                    type="button"
                    className="buton-link"
                    style={{ width: 'auto', padding: 0 }}
                    onClick={() => navigate(`/app/is-emirleri/${kayit.is_emri_bilgisi?.id}`)}
                  >
                    {kayit.is_emri_bilgisi.is_emri_numarasi}
                  </button>
                </p>
                <p style={{ margin: '0 0 4px 0' }}>
                  Durum: {isEmriDurumMetni(kayit.is_emri_bilgisi.durum)}
                </p>
                <p style={{ margin: '0 0 4px 0' }}>Onaylayan: {kayit.is_emri_bilgisi.olusturan}</p>
                <p style={{ margin: 0 }}>
                  Tarih: {new Date(kayit.is_emri_bilgisi.olusturulma_zamani).toLocaleString('tr-TR')}
                </p>
              </div>
            ) : kayit.kaynak === 'REPLAY' ? (
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                Replay (simülasyon) kaynaklı değerlendirmelerden otomatik iş emri açılması sistem politikası gereği kısıtlanmıştır.
              </p>
            ) : kayit.kaynak === 'MANUEL' || kayit.kaynak === 'ENTEGRASYON' ? (
              <>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  Öneriyi onaylayarak iş emri oluşturabilir veya değerlendirmeyi reddedebilirsiniz.
                </p>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className="buton-primer"
                    style={{ width: 'auto' }}
                    onClick={() => {
                      setIsEmriBaslik(`${kayit.makine.ad} - ${anaAksiyonMetni(bakim_karari.ana_aksiyon)}`)
                      setIsEmriAciklama(
                        `Makine: ${kayit.makine.ad} (${kayit.makine.kod})\nÖncelik: ${oncelikSeviyesiMetni(bakim_karari.oncelik_seviyesi)}\nAna Aksiyon: ${anaAksiyonMetni(bakim_karari.ana_aksiyon)}\nKarar Gerekçeleri: ${bakim_karari.gerekceler?.map((g) => g.mesaj).join('; ') || 'Yok'}`
                      )
                      setIdempotencyKey(crypto.randomUUID())
                      setIsEmriHatasi(null)
                      setIsEmriModalAcik(true)
                    }}
                  >
                    <Wrench size={18} />
                    <span>Onayla</span>
                  </button>
                  <button
                    type="button"
                    className="buton-sekonder"
                    style={{ width: 'auto' }}
                    onClick={() => {
                      setRedHatasi(null)
                      setRedTraceId(null)
                      setRedModalAcik(true)
                    }}
                  >
                    Reddet
                  </button>
                </div>
              </>
            ) : null}
          </div>
          </section>
        </div>
      )}

      {/* Sensör Snapshot Bölümü (Read-Only) */}
      <div className="dashboard-panel" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <Cpu size={20} color="var(--primary)" />
          <h3 style={{ margin: 0 }}>Ölçümün Alındığı Anki Sensör Değerleri</h3>
        </div>
        <p className="aciklama" style={{ marginBottom: '16px' }}>
          Bu değerler değerlendirme oluşturulduğu andaki ölçümleri gösterir.
        </p>

        <div className="sensor-kompakt-grid">
          <div className="metrik-kart">
            <span className="etiket">Ürün Tipi</span>
            <div className="deger" style={{ fontSize: '1.25rem' }}>
              {urunTipiMetni(sensor_snapshot.urun_tipi)}
            </div>
          </div>

          <div className="metrik-kart">
            <span className="etiket">Hava Sıcaklığı</span>
            <div className="deger" style={{ fontSize: '1.25rem' }}>
              {sayiFormatla(kelvinToCelsius(sensor_snapshot.hava_sicakligi_k))} <span style={{ fontSize: '0.85rem' }}>°C</span>
            </div>
          </div>

          <div className="metrik-kart">
            <span className="etiket">Proses Sıcaklığı</span>
            <div className="deger" style={{ fontSize: '1.25rem' }}>
              {sayiFormatla(kelvinToCelsius(sensor_snapshot.proses_sicakligi_k))} <span style={{ fontSize: '0.85rem' }}>°C</span>
            </div>
          </div>

          <div className="metrik-kart">
            <span className="etiket">Dönüş Hızı</span>
            <div className="deger" style={{ fontSize: '1.25rem' }}>
              {sayiFormatla(sensor_snapshot.donus_hizi_rpm, 0)} <span style={{ fontSize: '0.85rem' }}>rpm</span>
            </div>
          </div>

          <div className="metrik-kart">
            <span className="etiket">Tork</span>
            <div className="deger" style={{ fontSize: '1.25rem' }}>
              {sayiFormatla(sensor_snapshot.tork_nm)} <span style={{ fontSize: '0.85rem' }}>Nm</span>
            </div>
          </div>

          <div className="metrik-kart">
            <span className="etiket">Takım Aşınması</span>
            <div className="deger" style={{ fontSize: '1.25rem' }}>
              {sayiFormatla(sensor_snapshot.takim_asinmasi_dk, 0)} <span style={{ fontSize: '0.85rem' }}>dakika</span>
            </div>
          </div>
        </div>
      </div>

      {/* Physical Failure Types */}
      <div className="dashboard-panel" style={{ marginBottom: '24px' }}>
        <h3 style={{ margin: '0 0 16px 0', fontSize: '1.05rem' }}>Fiziksel Arıza Tipi Değerlendirmesi</h3>

        {kayit.belirsiz_fiziksel_tip ? (
          <div style={{ padding: '16px', background: 'var(--status-warning-bg)', border: '1px solid var(--status-warning-border)', borderRadius: '8px' }}>
            <p style={{ margin: 0, color: 'var(--status-warning-text)', fontWeight: 600 }}>
              Risk sinyali var ancak güvenilir bir fiziksel arıza tipi belirlenemedi. Teknik inceleme önerilir.
            </p>
          </div>
        ) : kayit.ariza_tipleri && kayit.ariza_tipleri.length > 0 ? (
          <div style={{ display: 'grid', gap: '12px' }}>
            {kayit.ariza_tipleri.map((at) => (
              <section
                key={at.id}
                className={`ariza-parca-grubu ${at.kod === 'TWF' ? 'deneysel' : ''}`}
              >
                <div className="ariza-grup-baslik">
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                    {arizaTipiMetni(at.kod)} <span className="etiket">({at.kod})</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Olasılık: %{Math.round(at.olasilik * 100)} (Karar Eşiği: %{Math.round(at.threshold * 100)})
                  </div>
                </div>

                <div>
                  {at.kod === 'TWF' ? (
                    <span className="etiket uyari" style={{ background: 'var(--status-warning-bg)', border: '1px solid var(--status-warning-border)', color: 'var(--status-warning-text)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <AlertTriangle size={14} />
                      <span>Deneysel sinyal (Veri desteği sınırlı)</span>
                    </span>
                  ) : at.guvenilir_aday ? (
                    <span className="etiket basarili" style={{ background: 'var(--status-success-bg)', border: '1px solid var(--status-success-border)', color: 'var(--status-success-text)' }}>
                      Güvenilir Aday
                    </span>
                  ) : null}
                </div>
                </div>
                {at.kod === 'TWF' && <p className="aciklama">Bakım önceliği ve operasyonel tedarik hesabında kullanılmadı.</p>}
                {kayit.erp_snapshotlari.filter((erp) => erp.ariza_tipi === at.kod).length > 0 ? (
                  <div className="parca-kompakt-liste" aria-label={`${at.kod} ilişkili bakım parçaları`}>
                    <h4>Bu arıza tipiyle ilişkili bakım parçaları</h4>
                    {kayit.erp_snapshotlari.filter((erp) => erp.ariza_tipi === at.kod).sort((a, b) => Number(a.stok_yeterli) - Number(b.stok_yeterli) || (b.tedarik_gun ?? 0) - (a.tedarik_gun ?? 0)).map((erp) => (
                      <div className="parca-kompakt-satir" key={erp.id}>
                        <div><strong>{erp.parca_adi_snapshot}</strong><small>{erp.parca_kodu_snapshot}</small></div>
                        <span>Gerekli <strong>{erp.gerekli_miktar}</strong></span>
                        <span>Stok <strong>{erp.kullanilabilir_stok ?? '—'}</strong> / Min. {erp.minimum_stok ?? '—'}</span>
                        <span>Tedarik <strong>{erp.tedarik_gun ?? '—'} gün</strong></span>
                        <span className={`rozet ${erp.stok_yeterli ? 'basarili' : 'uyari'}`}>Bu bakım için {erp.stok_yeterli ? 'yeterli' : 'yetersiz'}</span>
                        <small className="parca-aksiyon-metni">{erp.onerilen_aksiyon_snapshot}</small>
                      </div>
                    ))}
                  </div>
                ) : <p className="aciklama">Bu arıza tipi için snapshot alınmış parça eşleşmesi yok.</p>}
              </section>
            ))}
          </div>
        ) : (
          <p className="aciklama" style={{ margin: 0 }}>
            Bu değerlendirmede eşik üzeri fiziksel arıza tipi belirlenmemiştir.
          </p>
        )}
      </div>

      {/* SHAP / Model Feature Impacts */}
      {kayit.shap_etkileri && kayit.shap_etkileri.length > 0 && (
        <div className="dashboard-panel" style={{ marginBottom: '24px' }}>
          <h3 style={{ margin: '0 0 4px 0', fontSize: '1.05rem' }}>Riski Etkileyen Başlıca Değerler</h3>
          <p className="aciklama" style={{ marginBottom: '16px' }}>
            Bu göstergeler model kararını etkileyen ölçümleri açıklar; kesin fiziksel arıza nedenini kanıtlamaz.
          </p>

          <div style={{ display: 'grid', gap: '12px' }}>
            {[...kayit.shap_etkileri].sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value)).slice(0, tumModelEtkileri ? undefined : 3).map((etki, idx, sirali) => {
              const Icon = etki.yon === 'RISKI_ARTIRIR' ? TrendingUp : etki.yon === 'RISKI_AZALTIR' ? TrendingDown : Minus
              const color = etki.yon === 'RISKI_ARTIRIR' ? 'var(--status-critical-text)' : etki.yon === 'RISKI_AZALTIR' ? 'var(--status-success-text)' : 'var(--text-secondary)'

              return (
                <div
                  key={idx}
                  style={{
                    padding: '12px 16px',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>#{idx + 1} {etki.gorunen_ad}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Ölçülen: <strong>{sayiFormatla(etki.original_feature_value)}</strong> {etki.birim ?? ''}
                    </div>
                    <div style={{ marginTop: 6, width: `${Math.max(8, Math.abs(etki.shap_value) / Math.max(...sirali.map((x) => Math.abs(x.shap_value))) * 100)}%`, height: 4, background: color, borderRadius: 4 }} />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color, fontWeight: 600, fontSize: '0.9rem' }}>
                    <Icon size={16} />
                    <span>{yonMetni(etki.yon)} · SHAP {etki.shap_value >= 0 ? '+' : ''}{sayiFormatla(etki.shap_value, 4)}</span>
                  </div>
                </div>
              )
            })}
          </div>
          {kayit.shap_etkileri.length > 3 && <button type="button" className="buton-sekonder" style={{ marginTop: 12 }} onClick={() => setTumModelEtkileri((v) => !v)}>{tumModelEtkileri ? 'Daha az model etkisi göster' : 'Diğer model etkilerini göster'}</button>}
        </div>
      )}

      {/* Arıza tipi olmayan eski kayıtlar için snapshot geri dönüşü. */}
      {kayit.ariza_tipleri.length === 0 && <div className="dashboard-panel" style={{ marginBottom: '24px' }}>
        <h3 style={{ margin: '0 0 16px 0', fontSize: '1.05rem' }}>Parça ve Stok Durumu</h3>

        {!kayit.erp_snapshotlari || kayit.erp_snapshotlari.length === 0 ? (
          <div style={{ padding: '16px', background: 'var(--bg-secondary)', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <PackageSearch size={24} color="var(--text-secondary)" />
            <p className="aciklama" style={{ margin: 0 }}>
              Bu değerlendirme için doğrulanmış parça eşlemesi bulunmuyor.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '12px' }}>
            {kayit.erp_snapshotlari.filter((erp) => !erp.deneysel && erp.ariza_tipi !== 'TWF').sort((a, b) => Number(a.stok_yeterli) - Number(b.stok_yeterli) || (b.tedarik_gun ?? 0) - (a.tedarik_gun ?? 0)).map((erp) => {
              const stokYok = erp.stok_durumu === 'KAYIT_YOK'
              const stokSifir = erp.stok_durumu === 'MEVCUT' && erp.kullanilabilir_stok === 0

              return (
                <div
                  key={erp.id}
                  style={{
                    padding: '16px',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <strong style={{ fontSize: '1rem' }}>{erp.parca_adi_snapshot}</strong>
                      <span className="etiket">{erp.parca_kodu_snapshot}</span>
                      <span className="etiket" style={{ background: 'var(--bg-secondary)' }}>
                        {arizaTipiMetni(erp.ariza_tipi)}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                      <span>Gerekli Miktar: <strong>{erp.gerekli_miktar} adet</strong></span>

                      {stokYok ? (
                        <span style={{ color: 'var(--status-warning-text)', fontWeight: 600 }}>
                          ERP stok kaydı bulunamadı
                        </span>
                      ) : stokSifir ? (
                        <span style={{ color: 'var(--status-critical-text)', fontWeight: 600 }}>
                          Stok: 0 adet
                        </span>
                      ) : (
                        <span>Stok: <strong>{erp.kullanilabilir_stok ?? 0} adet</strong> (Min: {erp.minimum_stok ?? '-'})</span>
                      )}

                      {erp.tedarik_gun !== null && (
                        <span>Tedarik Süresi: <strong>{erp.tedarik_gun} gün</strong></span>
                      )}
                    </div>

                    {erp.onerilen_aksiyon_snapshot && (
                      <p style={{ margin: '8px 0 0 0', fontSize: '0.85rem', color: 'var(--text-main)' }}>
                        Önerilen Aksiyon: <em>{erp.onerilen_aksiyon_snapshot}</em>
                      </p>
                    )}
                  </div>

                  <div>
                    {stokYok ? (
                      <span className="etiket" style={{ background: 'var(--status-warning-bg)', color: 'var(--status-warning-text)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <PackageSearch size={14} />
                        Stok Kaydı Eksik
                      </span>
                    ) : erp.stok_yeterli ? (
                      <span className="etiket" style={{ background: 'var(--status-success-bg)', color: 'var(--status-success-text)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <PackageCheck size={14} />
                        Bu bakım için yeterli
                      </span>
                    ) : (
                      <span className="etiket" style={{ background: 'var(--status-critical-bg)', color: 'var(--status-critical-text)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <PackageX size={14} />
                        Bu bakım için yetersiz
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>}

      {kayit.ariza_tipleri.length === 0 && kayit.erp_snapshotlari.some((erp) => erp.deneysel || erp.ariza_tipi === 'TWF') && (
        <div className="dashboard-panel" style={{ marginBottom: '24px', borderColor: 'var(--status-warning-border)' }}>
          <h3 style={{ marginTop: 0 }}>Deneysel sinyal — bakım kararında kullanılmadı</h3>
          <p className="aciklama">Bu ilişkiler yalnızca inceleme bağlamıdır; bakım önceliği ve operasyonel tedarik kararında kullanılmadı.</p>
          <ul>
            {kayit.erp_snapshotlari.filter((erp) => erp.deneysel || erp.ariza_tipi === 'TWF').map((erp) => (
              <li key={erp.id}>{erp.parca_adi_snapshot} ({erp.parca_kodu_snapshot}) — {erp.onerilen_aksiyon_snapshot}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Collapsible Technical Details */}
      <div className="teknik-akordeon">
        <button
          type="button"
          className="teknik-akordeon-butonu"
          onClick={() => setTeknikAcik(!teknikAcik)}
        >
          <span>Teknik Detaylar ve Model Metadata</span>
          {teknikAcik ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {teknikAcik && (
          <div className="teknik-akordeon-icerik">
            <div><strong>Tahmin Kayıt ID:</strong> {kayit.id}</div>
            <div><strong>Destek / Takip Kodu (Trace ID):</strong> {kayit.trace_id}</div>
            <div><strong>Binary Model Sürümü:</strong> {tahmin.model_version}</div>
            <div><strong>Binary Pipeline Sürümü:</strong> {tahmin.pipeline_version}</div>
            <div><strong>Binary Eşik Değeri:</strong> {tahmin.threshold.toFixed(4)}</div>
            {kayit.failure_type_model_version && (
              <div><strong>Fiziksel Tip Model Sürümü:</strong> {kayit.failure_type_model_version}</div>
            )}
            {bakim_karari?.motor_surumu && (
              <div><strong>Bakım Karar Motoru Sürümü:</strong> {bakim_karari.motor_surumu}</div>
            )}
            {bakim_karari && (
              <>
              <div><strong>Teknik Aciliyet:</strong> {bakim_karari.teknik_aciliyet_skoru}/100</div>
              <div><strong>Tedarik Riski:</strong> {bakim_karari.tedarik_riski_skoru}/100</div>
              <div>
                <strong>Legacy Karar Skoru:</strong> {bakim_karari.nihai_oncelik_skoru}/100 — Eski karar motorunun açıklama/uyumluluk skoru; Genel Bakım Önceliği 1–5 değerinin yerine geçmez.
              </div>
              <div><strong>Canonical sıcaklık snapshot’ı:</strong> {sensor_snapshot.hava_sicakligi_k} K / {sensor_snapshot.proses_sicakligi_k} K</div>
              </>
            )}
          </div>
        )}
      </div>

      {/* İş Emri Oluşturma Modal */}
      {isEmriModalAcik && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '16px',
          }}
        >
          <div {...isEmriDialog} aria-labelledby="is-emri-dialog-title" className="kart" style={{ maxWidth: '520px', width: '100%', maxHeight: 'calc(100vh - 32px)', overflowY: 'auto' }}>
            <h3 id="is-emri-dialog-title">Bakım Kararını Onayla</h3>
            <p>Bu değerlendirmeyi onayladığınızda bakım ekibi için bir iş emri oluşturulacaktır.</p>
            {isEmriHatasi && <ErrorState mesaj={isEmriHatasi} />}

            <form onSubmit={(e) => void isEmriSubmit(e)}>
              <div>
                <label htmlFor="is-emri-baslik">İş Emri Başlığı</label>
                <input
                  data-dialog-initial-focus
                  id="is-emri-baslik"
                  type="text"
                  value={isEmriBaslik}
                  onChange={(e) => setIsEmriBaslik(e.target.value)}
                  required
                />
              </div>

              <div>
                <label htmlFor="is-emri-aciklama">Açıklama ve Talimatlar</label>
                <textarea
                  id="is-emri-aciklama"
                  value={isEmriAciklama}
                  onChange={(e) => setIsEmriAciklama(e.target.value)}
                  rows={4}
                  style={{
                    width: '100%',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '11px 14px',
                    font: 'inherit',
                    fontSize: '0.95rem',
                  }}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
                <button
                  type="button"
                  className="buton-sekonder"
                  onClick={() => setIsEmriModalAcik(false)}
                  disabled={isEmriOlusturuluyor}
                >
                  İptal
                </button>
                <button type="submit" className="buton-primer" disabled={isEmriOlusturuluyor}>
                  {isEmriOlusturuluyor ? 'Oluşturuluyor...' : 'Onayla ve İş Emri Oluştur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {redModalAcik && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '16px',
          }}
        >
          <div {...redDialog} aria-labelledby="red-dialog-title" className="kart" style={{ maxWidth: '520px', width: '100%', maxHeight: 'calc(100vh - 32px)', overflowY: 'auto' }}>
            <h3 id="red-dialog-title">Değerlendirmeyi Reddet</h3>
            <p>Bu öneriyi reddetmek istediğinizi onaylayın. İsterseniz bir neden belirtebilirsiniz.</p>
            {redHatasi && <ErrorState mesaj={redHatasi} traceId={redTraceId} />}

            <form onSubmit={(e) => void reddetSubmit(e)}>
              <label htmlFor="red-nedeni">Red nedeni (isteğe bağlı)</label>
              <textarea
                data-dialog-initial-focus
                id="red-nedeni"
                value={redNedeni}
                onChange={(e) => setRedNedeni(e.target.value)}
                rows={4}
                style={{ width: '100%' }}
              />
              <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
                <button
                  type="button"
                  className="buton-sekonder"
                  onClick={() => setRedModalAcik(false)}
                  disabled={reddediliyor}
                >
                  İptal
                </button>
                <button type="submit" className="buton-primer" disabled={reddediliyor}>
                  {reddediliyor ? 'Reddediliyor...' : 'Reddetmeyi Onayla'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
