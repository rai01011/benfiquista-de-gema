'use client'

// Acesso direto ao certificado, sem depender do e-mail.
// Trava: e-mail da compra + 4 últimos números do celular informado no pagamento.
// Erros aparecem num quadro (o que deu errado em vermelho, como corrigir em verde).
// O WhatsApp do suporte só libera depois de 2 tentativas que não deram certo
// (ou na hora, se a compra foi reembolsada ou bloqueou por tentativas).
import { useEffect, useState } from 'react'
import { CONFIG } from '@/lib/config'

type Quadro = {
  titulo: string
  erro: string
  correcao: string
  campo?: 'email' | 'digitos'
  suporte?: boolean
}

const CHAVE_FALHAS = 'dna-falhas-acesso'

export default function MeuCertificado() {
  const [email, setEmail] = useState('')
  const [digitos, setDigitos] = useState('')
  const [links, setLinks] = useState<string[]>([])
  const [enviando, setEnviando] = useState(false)
  const [falhas, setFalhas] = useState(0)
  const [quadro, setQuadro] = useState<Quadro | null>(null)
  const [avisoZap, setAvisoZap] = useState('')

  useEffect(() => {
    (window as unknown as { __siteCarregou?: boolean }).__siteCarregou = true
    try { setFalhas(Number(localStorage.getItem(CHAVE_FALHAS)) || 0) } catch {}
  }, [])

  const liberado = falhas >= 2
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const digitosOk = digitos.length === 4
  const linkZap = `https://wa.me/${CONFIG.whatsappSuporte}?text=${encodeURIComponent(`Olá! Comprei o certificado do ${CONFIG.nomeOferta} e preciso de ajuda para aceder.${email ? ` O meu e-mail da compra é ${email.trim()}.` : ''}${digitos ? ` Os 4 últimos números do meu telemóvel: ${digitos}.` : ''}`)}`

  function avisar(tipo: string, msg: string) {
    try { (window as unknown as { __avisarErro?: (t: string, m: string) => void }).__avisarErro?.(tipo, msg) } catch {}
  }

  function contarFalha(liberarDeVez = false) {
    const n = liberarDeVez ? Math.max(2, falhas + 1) : falhas + 1
    setFalhas(n)
    setAvisoZap('')
    try { localStorage.setItem(CHAVE_FALHAS, String(n)) } catch {}
    return n
  }

  function irParaCampo(campo?: 'email' | 'digitos') {
    setQuadro(null)
    if (!campo) return
    setTimeout(() => {
      const el = document.getElementById(campo) as HTMLInputElement | null
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el?.focus()
      el?.select()
    }, 150)
  }

  async function acessar() {
    if (enviando) return
    // Conferência antes de mandar (não conta como tentativa)
    if (!email.trim()) {
      setQuadro({ titulo: 'Falta o e-mail', erro: 'Não escreveste o e-mail.', correcao: 'Escreve o e-mail que usaste no pagamento. Ex.: oteunome@gmail.com', campo: 'email' })
      return
    }
    if (!emailOk) {
      setQuadro({ titulo: 'E-mail incompleto', erro: `"${email.trim()}" não é um e-mail completo.`, correcao: 'Escreve o e-mail completo, com @ e o final. Ex.: oteunome@gmail.com ou oteunome@hotmail.com', campo: 'email' })
      return
    }
    if (!digitosOk) {
      setQuadro({ titulo: 'Faltam os números', erro: digitos ? `Escreveste só ${digitos.length} número(s).` : 'Não escreveste os números do telemóvel.', correcao: 'Escreve os 4 ÚLTIMOS números do telemóvel que indicaste no pagamento. Ex.: se o número é 912 345 678, escreve 5678.', campo: 'digitos' })
      return
    }

    setEnviando(true)
    try {
      const r = await fetch('/api/acessar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, digitos }),
      })
      const j = await r.json().catch(() => ({ erro: `Erro ${r.status}.` }))
      if (r.ok && j.links?.length) {
        try { localStorage.removeItem(CHAVE_FALHAS) } catch {}
        if (j.links.length === 1) {
          window.location.href = j.links[0]
          return
        }
        setLinks(j.links)
        return
      }

      const codigo = String(j.codigo || '')
      const deVez = codigo === 'reembolsado' || codigo === 'muitas_tentativas'
      const n = contarFalha(deVez)
      const suporte = deVez || n >= 2

      if (codigo === 'email_nao_encontrado') {
        setQuadro({
          titulo: 'E-mail não encontrado',
          erro: `Não encontrámos nenhuma compra com o e-mail ${email.trim()}.`,
          correcao: suporte
            ? 'Já tentaste de novo e não deu. Fala com o nosso apoio no WhatsApp e nós libertamos o acesso num instante.'
            : 'Escreve o MESMO e-mail que usaste no pagamento. Confirma se não há letras trocadas ou em falta e se o final está certo (ex.: @gmail.com, @hotmail.com).',
          campo: 'email',
          suporte,
        })
      } else if (codigo === 'celular_nao_bate') {
        setQuadro({
          titulo: 'Os números do telemóvel não correspondem',
          erro: `Encontrámos a tua compra, mas o final ${digitos} não é do telemóvel usado no pagamento.`,
          correcao: suporte
            ? 'Já tentaste de novo e não deu. Fala com o nosso apoio no WhatsApp e nós libertamos o acesso num instante.'
            : 'Escreve os 4 ÚLTIMOS números do telemóvel que indicaste no pagamento (pode ser outro número que não o teu habitual).',
          campo: 'digitos',
          suporte,
        })
      } else if (codigo === 'reembolsado') {
        setQuadro({ titulo: 'Compra cancelada', erro: 'Essa compra aparece como cancelada ou reembolsada.', correcao: 'Se achas que é um engano, fala com o nosso apoio no WhatsApp.', suporte: true })
      } else if (codigo === 'muitas_tentativas') {
        setQuadro({ titulo: 'Demasiadas tentativas', erro: 'Foram muitas tentativas seguidas e o acesso ficou bloqueado durante um tempo.', correcao: 'Fala com o nosso apoio no WhatsApp e nós libertamos o acesso.', suporte: true })
      } else {
        setQuadro({ titulo: 'Não deu certo', erro: j.erro || 'Não foi possível aceder agora.', correcao: suporte ? 'Fala com o nosso apoio no WhatsApp.' : 'Confirma a tua internet e carrega em ACEDER de novo.', suporte })
      }
    } catch {
      const n = contarFalha()
      setQuadro({ titulo: 'Sem conexão', erro: 'Não conseguimos ligar ao site agora.', correcao: n >= 2 ? 'Fala com o nosso apoio no WhatsApp.' : 'Confirma a tua internet e carrega em ACEDER de novo.', suporte: n >= 2 })
    } finally {
      setEnviando(false)
    }
  }

  function cliqueZap(ev: React.MouseEvent<HTMLAnchorElement>) {
    if (liberado) return
    ev.preventDefault()
    let msg = 'Antes de falares connosco no WhatsApp, tenta entrar: escreve o e-mail que usaste no pagamento, os 4 últimos números do teu telemóvel e carrega em ACEDER AO MEU CERTIFICADO.'
    let campo: 'email' | 'digitos' = 'email'
    if (falhas === 1) { msg = 'Tenta corrigir mais uma vez e carrega em ACEDER AO MEU CERTIFICADO. Se não der outra vez, o WhatsApp fica disponível na hora.' }
    else if (emailOk && !digitosOk) { msg = 'Falta só escrever os 4 últimos números do telemóvel que usaste no pagamento e carregar em ACEDER AO MEU CERTIFICADO.'; campo = 'digitos' }
    else if (!emailOk && digitosOk) msg = 'Falta escrever o e-mail que usaste no pagamento e carregar em ACEDER AO MEU CERTIFICADO.'
    else if (emailOk && digitosOk) { msg = 'Carrega primeiro no botão ACEDER AO MEU CERTIFICADO aí em cima.'; campo = 'digitos' }
    setAvisoZap(msg)
    irParaCampo(campo)
    avisar('whatsapp_bloqueado', `tentativas ${falhas}, e-mail ${emailOk ? 'preenchido' : 'vazio'}, números ${digitosOk ? 'preenchidos' : 'vazios'}`)
  }

  return (
    <main className="pagina">
      <h1 className="logo">ADN <span>ENCARNADO</span></h1>
      <p className="selo">ÁREA DO ADEPTO ❤️🦅</p>
      <h2 className="pergunta">Acede ao teu certificado</h2>
      <p className="texto">Escreve o e-mail e os 4 últimos números do telemóvel que usaste no pagamento.</p>

      <div className="cartao">
        <label htmlFor="email">E-mail da compra</label>
        <input
          id="email" type="email" inputMode="email" autoComplete="email"
          value={email} onChange={(e) => setEmail(e.target.value)} placeholder="oteuemail@exemplo.com"
        />
        <label htmlFor="digitos">4 últimos números do telemóvel</label>
        <input
          id="digitos" inputMode="numeric" maxLength={4} autoComplete="off"
          value={digitos} onChange={(e) => setDigitos(e.target.value.replace(/\D/g, '').slice(0, 4))}
          placeholder="Ex.: 5766"
          onKeyDown={(e) => { if (e.key === 'Enter') acessar() }}
        />
      </div>

      <button className="botao" disabled={enviando} onClick={acessar}>
        {enviando ? 'A PROCURAR...' : 'ACEDER AO MEU CERTIFICADO →'}
      </button>

      {links.length > 1 && (
        <div className="botoes" style={{ marginTop: 18 }}>
          {links.map((l, i) => (
            <a key={l} className="botao secundario" href={l}>CERTIFICADO {i + 1}</a>
          ))}
        </div>
      )}

      <div hidden={!CONFIG.whatsappSuporte} style={{ marginTop: 26, textAlign: 'center' }}>
        <p className="texto" style={{ fontSize: 14, marginBottom: 10 }}>
          {liberado ? 'Já pagaste e não consegues entrar? Fala connosco agora:' : 'Precisas de ajuda? Fala connosco:'}
        </p>
        <a
          href={linkZap}
          target="_blank" rel="noreferrer"
          onClick={cliqueZap}
          style={{ ...estiloZap, opacity: liberado ? 1 : 0.85 }}
        >
          <IconeZap />
          FALAR NO WHATSAPP
        </a>
        {avisoZap && (
          <p style={{
            margin: '12px auto 0', maxWidth: 360, background: '#fff7d6', color: '#5b4300', border: '1px solid #f0d27a',
            borderRadius: 12, padding: '12px 14px', fontSize: 14, lineHeight: 1.45, textAlign: 'left',
          }}>
            ⚠️ {avisoZap}
          </p>
        )}
        <p className="texto" style={{ fontSize: 13, marginTop: 12, opacity: 0.8 }}>
          Ou por e-mail: <a className="link" href={`mailto:${CONFIG.emailSuporte}`}>{CONFIG.emailSuporte}</a>
        </p>
      </div>

      {quadro && (
        <div
          role="dialog" aria-modal="true"
          onClick={() => irParaCampo(quadro.campo)}
          style={{
            position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,.55)',
            display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '24px 16px', overflowY: 'auto',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#fff', borderRadius: 16, width: '100%', maxWidth: 400, marginTop: '8vh',
              boxShadow: '0 20px 50px rgba(0,0,0,.35)', overflow: 'hidden', textAlign: 'left',
              fontFamily: 'inherit', animation: 'quadroEntra .18s ease-out',
            }}
          >
            <style>{'@keyframes quadroEntra{from{transform:translateY(-12px);opacity:0}to{transform:none;opacity:1}}'}</style>
            <div style={{ background: '#dc2626', color: '#fff', padding: '12px 18px', fontWeight: 800, fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span aria-hidden="true">❌</span> {quadro.titulo}
            </div>
            <div style={{ padding: '16px 18px 18px' }}>
              <p style={{ margin: 0, color: '#b91c1c', fontSize: 16, fontWeight: 700, lineHeight: 1.4 }}>{quadro.erro}</p>
              <div style={{ marginTop: 14, background: '#ecfdf3', border: '1px solid #bbf7d0', borderRadius: 12, padding: '12px 14px' }}>
                <p style={{ margin: '0 0 4px', color: '#15803d', fontWeight: 800, fontSize: 13, letterSpacing: 0.3 }}>✅ COMO CORRIGIR</p>
                <p style={{ margin: 0, color: '#166534', fontSize: 15, lineHeight: 1.45, fontWeight: 600 }}>{quadro.correcao}</p>
              </div>

              {quadro.suporte ? (
                <>
                  <a href={linkZap} hidden={!CONFIG.whatsappSuporte} target="_blank" rel="noreferrer" style={{ ...estiloZap, marginTop: 16, maxWidth: 'none' }}>
                    <IconeZap />
                    FALAR COM O APOIO
                  </a>
                  <button
                    onClick={() => irParaCampo(quadro.campo)}
                    style={{ display: 'block', width: '100%', marginTop: 10, padding: '12px', borderRadius: 999, border: '1px solid #d4d4d8', background: '#fff', color: '#3f3f46', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}
                  >
                    Tentar de novo
                  </button>
                </>
              ) : (
                <button
                  onClick={() => irParaCampo(quadro.campo)}
                  style={{ display: 'block', width: '100%', marginTop: 16, padding: '14px', borderRadius: 999, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 16, cursor: 'pointer' }}
                >
                  {quadro.campo === 'email' ? 'CORRIGIR O E-MAIL' : quadro.campo === 'digitos' ? 'CORRIGIR OS NÚMEROS' : 'PERCEBI'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

const estiloZap: React.CSSProperties = {
  display: CONFIG.whatsappSuporte ? 'inline-flex' : 'none', alignItems: 'center', justifyContent: 'center', gap: 10,
  background: '#25D366', color: '#fff', fontWeight: 800, fontSize: 16, letterSpacing: 0.3,
  padding: '14px 22px', borderRadius: 999, textDecoration: 'none', boxShadow: '0 6px 18px rgba(37,211,102,.35)',
  width: '100%', maxWidth: 360, boxSizing: 'border-box',
}

function IconeZap() {
  return (
    <svg width="22" height="22" viewBox="0 0 32 32" fill="#fff" aria-hidden="true"><path d="M16.04 3C8.86 3 3.05 8.8 3.05 15.97c0 2.29.6 4.52 1.74 6.49L3 29l6.72-1.76a12.9 12.9 0 0 0 6.31 1.62h.01c7.17 0 12.98-5.8 12.98-12.97C29.02 8.8 23.21 3 16.04 3zm0 23.68h-.01a10.7 10.7 0 0 1-5.46-1.5l-.39-.23-3.99 1.05 1.06-3.89-.25-.4a10.67 10.67 0 0 1-1.64-5.74c0-5.9 4.8-10.7 10.7-10.7 5.9 0 10.69 4.8 10.69 10.7 0 5.9-4.8 10.71-10.71 10.71zm5.87-8.02c-.32-.16-1.9-.94-2.2-1.05-.29-.11-.5-.16-.72.16-.21.32-.83 1.05-1.01 1.26-.19.21-.37.24-.69.08-.32-.16-1.36-.5-2.59-1.6-.96-.85-1.6-1.91-1.79-2.23-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66 0 1.57 1.14 3.09 1.3 3.3.16.21 2.25 3.43 5.45 4.81.76.33 1.36.53 1.82.67.77.24 1.46.21 2.01.13.61-.09 1.9-.78 2.16-1.53.27-.75.27-1.39.19-1.53-.08-.13-.29-.21-.61-.37z"/></svg>
  )
}
