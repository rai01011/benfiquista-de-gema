'use client'
// Banner de cookies (RGPD): Meta Pixel e UTMify só carregam depois de "Aceitar".
// A escolha fica guardada neste navegador. "Recusar" tem o mesmo destaque que "Aceitar".
import { useEffect, useState } from 'react'
import Rastreamento from './Rastreamento'

const CHAVE = 'dna-cookies'

export default function Consentimento() {
  const [escolha, setEscolha] = useState<'sim' | 'nao' | null | 'carregando'>('carregando')

  useEffect(() => {
    try {
      const v = localStorage.getItem(CHAVE)
      setEscolha(v === 'sim' || v === 'nao' ? v : null)
    } catch {
      setEscolha(null)
    }
  }, [])

  function decidir(v: 'sim' | 'nao') {
    try { localStorage.setItem(CHAVE, v) } catch {}
    setEscolha(v)
  }

  if (escolha === 'carregando') return null
  if (escolha === 'sim') return <Rastreamento />
  if (escolha === 'nao') return null

  return (
    <div
      role="dialog" aria-label="Cookies"
      style={{
        position: 'fixed', left: 12, right: 12, bottom: 12, zIndex: 900, maxWidth: 520, margin: '0 auto',
        background: '#fff', color: '#1f1f1f', borderRadius: 14, padding: '14px 16px',
        boxShadow: '0 10px 30px rgba(0,0,0,.35)', fontSize: 14, lineHeight: 1.45,
      }}
    >
      <p style={{ margin: 0 }}>
        🍪 Usamos cookies para medir a publicidade e melhorar o site. Podes aceitar ou recusar.{' '}
        <a href="/privacidade" style={{ color: '#b0102a', fontWeight: 700 }}>Saber mais</a>
      </p>
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <button onClick={() => decidir('nao')} style={botao}>Recusar</button>
        <button onClick={() => decidir('sim')} style={botao}>Aceitar</button>
      </div>
    </div>
  )
}

const botao: React.CSSProperties = {
  flex: 1, padding: '10px 12px', borderRadius: 999, border: '2px solid #b0102a', background: '#fff',
  color: '#b0102a', fontWeight: 800, fontSize: 14, cursor: 'pointer',
}
