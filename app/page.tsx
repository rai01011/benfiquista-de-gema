'use client'

import { CSSProperties, KeyboardEvent, useEffect, useRef, useState } from 'react'
import { CONFIG, sorteioLiberado } from '@/lib/config'
import { MODELOS } from '@/lib/modelos'
import { nomeValido, primeiroNome } from '@/lib/formatos'
import { guardarUtms, linkDoCheckout, idSessao, registrar, varianteAtual, Variante } from '@/lib/rastreio'
import CertificadoCanvas, { carregarBase } from '@/components/CertificadoCanvas'
import Revelando from '@/components/Revelando'
import Confete from '@/components/Confete'
import CarregandoNatal from '@/components/CarregandoNatal'
import Contador from '@/components/Contador'
import SeloDna from '@/components/SeloDna'

// Arte do selo do resultado (public/images). Vazio = selo desenhado (components/SeloDna.tsx).
const SELO_RESULTADO: string = '/images/benfiquista-de-gema.webp'

// ─────────────────────────────────────────────────────────────
// TEXTOS DO QUIZ (pode editar à vontade)
// Cada resposta tem a conquista e o trecho que entra no resultado.
// ─────────────────────────────────────────────────────────────

type Resposta = { texto: string; icone: string; conquista: string }

const ORIGEM: (Resposta & { titulo: string; frase: string })[] = [
  { texto: 'Herança do meu pai ou da minha mãe.', icone: '👪', conquista: 'Herança de Família', titulo: 'de família', frase: 'O Benfica chegou até ti pela tua família.' },
  { texto: 'Os meus avós falavam-me do Eusébio.', icone: '👴', conquista: 'Tradição de Gerações', titulo: 'de geração em geração', frase: 'Os teus avós ensinaram-te a ser do Glorioso.' },
  { texto: 'Foi na Luz, paixão à primeira vista.', icone: '🏟️', conquista: 'Escolha do Coração', titulo: 'por escolha do coração', frase: 'Ninguém escolheu por ti: o Benfica foi decisão tua.' },
  { texto: 'Desde pequeno, nem me lembro como começou.', icone: '🍼', conquista: 'Paixão de Berço', titulo: 'de berço', frase: 'És do Benfica desde antes de te lembrares.' },
]

const LEALDADE: (Resposta & { frase: string })[] = [
  { texto: 'Sofria, mas nunca abandonei.', icone: '🤝', conquista: 'Fiel nas Horas Difíceis', frase: 'Nas fases difíceis, continuaste ao lado do clube.' },
  { texto: 'Sempre acreditei que voltaríamos ao topo.', icone: '⛰️', conquista: 'Fé Inabalável', frase: 'Nas fases difíceis, nunca deixaste de acreditar.' },
  { texto: 'Defendia o Benfica contra toda a gente.', icone: '🛡️', conquista: 'Defensor do Glorioso', frase: 'Nas fases difíceis, defendeste o Benfica contra toda a gente.' },
  { texto: 'Na vitória ou na derrota, sou Benfica.', icone: '⚖️', conquista: 'Benfica em Todas as Fases', frase: 'Na vitória ou na derrota, nunca mudaste de lado.' },
]

const LEMAS: Resposta[] = [
  { texto: 'E pluribus unum!', icone: '❤️', conquista: 'De Muitos, Um' },
  { texto: 'Uma paixão que passa de pais para filhos.', icone: '👪', conquista: 'Elo de Gerações' },
  { texto: 'Nunca desisto do meu Glorioso.', icone: '👊', conquista: 'Coração de Adepto' },
  { texto: 'Benfica, a minha vida, a minha história, o meu amor!', icone: '🏆', conquista: 'Amor Encarnado' },
]

const PERGUNTAS = [
  { titulo: 'Como nasceu a tua paixão pelo Benfica?', subtitulo: 'Todas as grandes paixões têm uma história.', imagem: '/images/etapa-2.webp', respostas: ORIGEM },
  { titulo: 'Nos momentos mais difíceis, como era a tua relação com o Benfica?', subtitulo: 'Ser benfiquista vai muito além das vitórias.', imagem: '/images/etapa-3.webp', respostas: LEALDADE },
  { titulo: 'Qual destas frases mais te representa?', subtitulo: 'Escolhe a que mais te toca no coração.', imagem: null, respostas: LEMAS },
]

// Características agrupadas (sem repetir a mesma coisa em 6 linhas)
const BENEFICIOS = [
  { icone: '✍️', titulo: 'O teu nome no modelo que escolheste', texto: 'Ajustado e centrado na arte, com acentos e nomes compostos.' },
  { icone: '🔢', titulo: 'Numeração comemorativa individual', texto: `Com a assinatura da Comissão ${CONFIG.nomeOferta} e a data de emissão.` },
  { icone: '📄', titulo: 'PDF em alta qualidade + imagem', texto: 'Pronto para imprimir, emoldurar ou partilhar.' },
  { icone: '📩', titulo: 'Entrega no teu e-mail', texto: 'Assim que o pagamento for confirmado.' },
]

const NOMES_ETAPA: Record<number, string> = {
  2: 'Pergunta 1 de 3',
  3: 'Pergunta 2 de 3',
  4: 'Pergunta 3 de 3',
  5: 'O teu resultado',
  6: 'Escolhe o teu modelo',
  7: 'A tua oferta',
}

const ESPERA_RESPOSTA = 400 // ms até avançar depois de tocar na resposta
const CHAVE_PROGRESSO = 'dna_quiz'

// Modelo que combina com as respostas (destaque, sem esconder os outros)
function modeloRecomendado(r: string[]): string {
  if (r[1] === LEALDADE[1].texto) return 'campeao-2026' // acreditou que voltaria ao topo
  if (r[0] === ORIGEM[0].texto || r[0] === ORIGEM[1].texto || r[2] === LEMAS[1].texto) return 'paixao-eterna' // família
  if (r[1] === LEALDADE[0].texto || r[1] === LEALDADE[2].texto) return 'torcedor-raiz' // nunca abandona
  return 'classico'
}

// ─────────────────────────────────────────────────────────────

// Preço "De" da promoção (riscado), em lib/config.ts. null = sem preço riscado.
const PRECO_DE = CONFIG.promocao.precoDe

// Fim da condição do dia: 23:59:59 de hoje no horário de Brasília (igual pra todo mundo).
// À meia-noite o contador recomeça para o novo dia.
// (horário de Lisboa, que muda entre inverno e verão)
function fimDeHojeBrasil(): number {
  const agora = new Date()
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora)
  const fuso = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Lisbon', timeZoneName: 'shortOffset' }).formatToParts(agora).find((p) => p.type === 'timeZoneName')?.value || 'GMT'
  const m = fuso.match(/GMT([+-]\d+)?/)
  const horas = m && m[1] ? Number(m[1]) : 0
  const offset = `${horas >= 0 ? '+' : '-'}${String(Math.abs(horas)).padStart(2, '0')}:00`
  return new Date(`${hoje}T23:59:59.999${offset}`).getTime()
}

const atraso = (i: number) => ({ '--i': i }) as CSSProperties
const FOCAVEIS = 'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function Quiz() {
  const [etapa, setEtapa] = useState(1)
  const [saindo, setSaindo] = useState(false)
  const [direcao, setDirecao] = useState<'frente' | 'tras'>('frente')
  const [revelando, setRevelando] = useState(false)
  const [confete, setConfete] = useState(0)
  const [reduzido, setReduzido] = useState(false)
  const [variante, setVariante] = useState<Variante>('padrao')

  const [respostas, setRespostas] = useState<string[]>(['', '', ''])
  const [nome, setNome] = useState('')
  const [erroNome, setErroNome] = useState('')
  const [modelo, setModelo] = useState('')
  const [zoom, setZoom] = useState<string | null>(null)
  const [leadId, setLeadId] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [imagemOferta, setImagemOferta] = useState<string | null>(null)
  const [conquista, setConquista] = useState<{ texto: string; id: number } | null>(null)
  const [carregandoNatal, setCarregandoNatal] = useState(false)
  const [indoCheckout, setIndoCheckout] = useState(false)
  const indoRef = useRef(false)
  const [fimPromo, setFimPromo] = useState<number | null>(null)

  const travado = useRef(false)
  const jaNavegou = useRef(false)
  const timerConquista = useRef<ReturnType<typeof setTimeout> | null>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  const campoNome = useRef<HTMLInputElement>(null)
  const dialogo = useRef<HTMLDivElement>(null)
  const gatilhoZoom = useRef<HTMLButtonElement | null>(null)
  const inicioRevelacao = useRef(0)
  const primeiraTela = useRef(true)
  const restaurado = useRef(false)

  // ── Início: UTMs, movimento reduzido, variante e retomada da sessão ──
  useEffect(() => {
    guardarUtms()
    idSessao()
    setVariante(varianteAtual())
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduzido(mq.matches)
    const mudou = () => setReduzido(mq.matches)
    mq.addEventListener('change', mudou)

    // Recarregou a página ou voltou do checkout? Retoma de onde parou (mesma aba).
    let etapaInicial = 1
    try {
      const salvo = JSON.parse(sessionStorage.getItem(CHAVE_PROGRESSO) || 'null')
      if (salvo && salvo.etapa > 1 && salvo.etapa <= 7) {
        const r: string[] = Array.isArray(salvo.respostas) ? salvo.respostas : ['', '', '']
        let e = salvo.etapa as number
        if (e >= 5 && !(r[0] && r[1] && r[2])) e = 2
        if (e >= 6 && !nomeValido(salvo.nome || '')) e = 5
        if (e === 7 && (!salvo.leadId || !salvo.modelo)) e = 6
        setRespostas(r)
        setNome(salvo.nome || '')
        setModelo(salvo.modelo || '')
        setLeadId(salvo.leadId || '')
        setEtapa(e)
        etapaInicial = e
      }
    } catch {}
    restaurado.current = true
    if (etapaInicial === 1) registrar('visita')
    return () => mq.removeEventListener('change', mudou)
  }, [])

  // guarda o progresso a cada mudança (sessionStorage = só esta aba)
  useEffect(() => {
    if (!restaurado.current) return
    try {
      sessionStorage.setItem(CHAVE_PROGRESSO, JSON.stringify({ etapa, respostas, nome, modelo, leadId }))
    } catch {}
  }, [etapa, respostas, nome, modelo, leadId])

  // a cada etapa nova, o foco vai pro título (teclado e leitor de tela acompanham)
  useEffect(() => {
    if (revelando) return
    if (primeiraTela.current) { primeiraTela.current = false; return }
    titulo.current?.focus({ preventScroll: true })
  }, [etapa, revelando])

  // métricas de tela vista
  useEffect(() => {
    if (revelando) return
    if (etapa === 5) registrar('resultado_visto', inicioRevelacao.current ? { ms: performance.now() - inicioRevelacao.current } : undefined)
    if (etapa === 7) registrar('oferta_vista')
  }, [etapa, revelando])

  // ── Janela de ampliação: foco preso dentro, fundo inerte, Esc fecha ──
  useEffect(() => {
    if (!zoom) return
    document.body.style.overflow = 'hidden'
    const caixa = dialogo.current
    caixa?.querySelector<HTMLButtonElement>('.zoom-fechar')?.focus()
    return () => { document.body.style.overflow = '' }
  }, [zoom])

  function abrirZoom(id: string, botao: HTMLButtonElement) {
    gatilhoZoom.current = botao
    setZoom(id)
  }

  function fecharZoom() {
    setZoom(null)
    // devolve o foco para a lupa que abriu a janela
    requestAnimationFrame(() => gatilhoZoom.current?.focus())
  }

  function tecladoNoDialogo(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') { e.preventDefault(); fecharZoom(); return }
    if (e.key !== 'Tab' || !dialogo.current) return
    const itens = Array.from(dialogo.current.querySelectorAll<HTMLElement>(FOCAVEIS))
    if (!itens.length) return
    const primeiro = itens[0]
    const ultimo = itens[itens.length - 1]
    if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus() }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus() }
  }

  // ── Navegação ──
  function irPara(n: number) {
    jaNavegou.current = true
    setDirecao(n > etapa ? 'frente' : 'tras')
    const trocar = () => {
      setEtapa(n)
      setSaindo(false)
      travado.current = false
      window.scrollTo({ top: 0 })
    }
    if (reduzido) return trocar()
    setSaindo(true)
    setTimeout(trocar, 180)
  }

  function mostrarConquista(texto: string) {
    if (timerConquista.current) clearTimeout(timerConquista.current)
    setConquista({ texto, id: Date.now() })
    timerConquista.current = setTimeout(() => setConquista(null), 2600)
  }

  function responder(indice: number, r: Resposta) {
    if (travado.current) return
    travado.current = true
    const novas = [...respostas]
    novas[indice] = r.texto
    setRespostas(novas)
    registrar(`pergunta_${indice + 1}` as 'pergunta_1')
    if (indice < 2) mostrarConquista(r.conquista)
    if (indice === 0) {
      MODELOS.forEach((m) => carregarBase(m.id).catch(() => {}))
      if (SELO_RESULTADO) new Image().src = SELO_RESULTADO // já baixa o selo do resultado
    }
    setTimeout(() => {
      if (indice < 2) irPara(etapa + 1)
      else {
        inicioRevelacao.current = performance.now() - ESPERA_RESPOSTA
        setRevelando(true)
        travado.current = false
      }
    }, ESPERA_RESPOSTA)
  }

  function terminarRevelacao() {
    setRevelando(false)
    setDirecao('frente')
    setEtapa(5)
    window.scrollTo({ top: 0 })
    setConfete((n) => n + 1)
  }

  function confirmarNome() {
    if (!nomeValido(nome)) {
      setErroNome('Escreve o teu nome para personalizar o certificado.')
      campoNome.current?.focus()
      return
    }
    setErroNome('')
    registrar('nome_validado')
    mostrarConquista('Nome na História')
    irPara(6)
  }

  async function confirmarModelo(id = modelo) {
    if (!id || salvando) return
    setSalvando(true)
    try {
      const r = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, modelo: id, respostas, sessao: idSessao(), variante }),
      })
      const j = await r.json()
      if (!r.ok) throw new Error(j.erro)
      setModelo(id)
      setLeadId(j.id)
      try {
        localStorage.setItem('dna_lead', j.id)
        localStorage.setItem('dna_nome', nome)
        localStorage.setItem('dna_modelo', id)
      } catch {}
      registrar('modelo_escolhido')
      setImagemOferta(null)
      setZoom(null)
      let jaViu = false
      try { jaViu = sessionStorage.getItem('dna_carregamento_visto') === '1' } catch {}
      if (jaViu) irPara(7)
      else {
        window.scrollTo({ top: 0 })
        setCarregandoNatal(true)
      }
    } catch (e) {
      alert((e as Error).message || 'Não foi possível continuar. Tenta de novo.')
    } finally {
      setSalvando(false)
    }
  }

  function terminarCarregamento() {
    try { sessionStorage.setItem('dna_carregamento_visto', '1') } catch {}
    setCarregandoNatal(false)
    setDirecao('frente')
    setEtapa(7)
    window.scrollTo({ top: 0 })
  }

  // promoção: só vale com preço de referência verdadeiro e data real de fim (lib/config.ts)
  useEffect(() => {
    if (etapa !== 7) return
    setFimPromo(fimDeHojeBrasil())
    setConfete((n) => n + 1) // confete na entrada da oferta
  }, [etapa])

  // botão de compra (protegido contra clique duplo)
  function comprar() {
    if (indoRef.current) return // trava imediata (não espera o React redesenhar)
    const url = linkDoCheckout(leadId)
    if (!url) {
      alert('Checkout ainda não configurado (lib/config.ts).')
      return
    }
    indoRef.current = true
    setIndoCheckout(true)
    registrar('clique_cta') // clique ≠ checkout iniciado (esse vem da Hotmart)
    window.location.href = url
    setTimeout(() => { indoRef.current = false; setIndoCheckout(false) }, 4000) // se a pessoa voltar sem sair da página
  }

  // ao voltar do checkout (página restaurada do cache), libera o botão de novo
  useEffect(() => {
    const voltou = (e: PageTransitionEvent) => { if (e.persisted) { indoRef.current = false; setIndoCheckout(false) } }
    window.addEventListener('pageshow', voltou)
    return () => window.removeEventListener('pageshow', voltou)
  }, [])

  // ── Dados derivados (recalculados se a pessoa voltar e mudar uma resposta) ──
  const origem = ORIGEM.find((o) => o.texto === respostas[0])
  const lealdade = LEALDADE.find((l) => l.texto === respostas[1])
  const lema = LEMAS.find((l) => l.texto === respostas[2])
  const recomendado = modeloRecomendado(respostas)
  const modeloEscolhido = MODELOS.find((m) => m.id === modelo)
  const modeloZoom = MODELOS.find((m) => m.id === zoom)
  const classeEtapa = `etapa ${saindo ? 'saindo' : 'entrando'} ${direcao}`
  // Primeira tela no primeiro carregamento: aparece direto, sem fade
  // (o PageSpeed não mede o carregamento se a tela começa invisível: erro NO_LCP)
  const classeEntrada = jaNavegou.current ? classeEtapa : `etapa ${saindo ? 'saindo' : ''}`
  const nomeDaEtapa = NOMES_ETAPA[etapa] || ''
  const comSorteio = sorteioLiberado()
  const precoDe = fimPromo ? PRECO_DE : null
  const desconto = precoDe ? Math.round((1 - CONFIG.precoValor / precoDe) * 100) : 0
  const reais = (v: number) => v.toFixed(2).replace('.', ',') + ' €'

  return (
    <>
      <div className="conteudo" inert={!!zoom}>
        <main className="quiz">
          <Confete key={confete} ativo={confete > 0} />

          {etapa > 1 && !revelando && !carregandoNatal && (
            <header className="topo">
              <div className="topo-linha">
                <button className="voltar" onClick={() => irPara(etapa - 1)} aria-label="Voltar à etapa anterior">
                  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
                <div className="topo-info">
                  <span className="topo-etapa">{nomeDaEtapa}</span>
                  <div
                    className="progresso"
                    role="progressbar"
                    aria-label="Progresso do teste"
                    aria-valuemin={0}
                    aria-valuemax={6}
                    aria-valuenow={etapa - 1}
                    aria-valuetext={nomeDaEtapa}
                  >
                    <div style={{ transform: `scaleX(${(etapa - 1) / 6})` }} />
                  </div>
                </div>
              </div>
              {/* feedback curto de conquista: dentro do cabeçalho, nunca por cima do título */}
              <p className="topo-conquista" role="status">
                {conquista && <span key={conquista.id}>🏅 Conquista: <b>{conquista.texto}</b></span>}
              </p>
            </header>
          )}

          {/* Pré-carrega o GIF do Tenor escondido durante as perguntas (assim o loading já abre com ele pronto) */}
          {!revelando && CONFIG.gifRevelacao && etapa >= 2 && etapa <= 4 && (
            <iframe
              src={`https://tenor.com/embed/${CONFIG.gifRevelacao}`}
              title=""
              aria-hidden="true"
              tabIndex={-1}
              style={{ position: 'fixed', left: '-9999px', top: 0, width: 300, height: 300, border: 0, opacity: 0, pointerEvents: 'none' }}
            />
          )}
          {revelando && <Revelando respostas={respostas} reduzido={reduzido} onFim={terminarRevelacao} />}
          {carregandoNatal && <CarregandoNatal comSorteio={comSorteio} reduzido={reduzido} onFim={terminarCarregamento} />}

          {/* ── ETAPA 1: Entrada ── */}
          {!revelando && etapa === 1 && (
            <section className={`${classeEntrada} entrada`} key="e1">
              <p className="stg sobretitulo" style={atraso(0)}>EDIÇÃO COMEMORATIVA 2026</p>
              <h1 className="stg logo" style={atraso(1)} ref={titulo} tabIndex={-1}>ADN <span>ENCARNADO</span></h1>
              <p className="stg frase-forte" style={atraso(2)}>
                O Benfica não é só o meu clube.<br />É parte de quem eu sou.
              </p>
              {/* Leque com os 4 certificados flutuando */}
              <style>{`
                .leque { position: relative; height: clamp(195px, 52vw, 245px); margin: 6px -16px 14px; overflow: hidden; }
                .leque::before { content: ''; position: absolute; left: 50%; top: 52%; width: 90%; height: 70%; transform: translate(-50%, -50%);
                  background: radial-gradient(ellipse, rgba(229,195,103,.28), transparent 68%); filter: blur(6px); }
                .carta { position: absolute; left: 50%; top: 57%; width: var(--w); margin-left: calc(var(--w) / -2);
                  transform: translate(var(--x), calc(-50% + var(--y))) rotate(var(--r)); z-index: var(--z); }
                .carta img { width: 100%; height: auto; border-radius: 8px; border: 3px solid #e5c367;
                  box-shadow: 0 14px 28px rgba(0,0,0,.55); animation: flutuar 3.2s ease-in-out infinite; animation-delay: var(--d); }
                @keyframes flutuar { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
                .carta.atras { --w: 40%; }
                .carta.atras img { filter: brightness(.82); }
                .carta.frente { --w: 50%; }
              `}</style>
              <div className="stg leque" style={atraso(3)} role="img" aria-label="Os quatro modelos do Certificado de Benfiquista de Gema">
                <div className="carta atras" style={{ '--x': '0%', '--y': '-40%', '--r': '0deg', '--z': 1, '--d': '-1.6s' } as CSSProperties}>
                  <img src="/images/capa-campeao-2026.webp" alt="" width={540} height={360} fetchPriority="low" decoding="async" />
                </div>
                <div className="carta atras" style={{ '--x': '-56%', '--y': '4%', '--r': '-9deg', '--z': 2, '--d': '-0.8s' } as CSSProperties}>
                  <img src="/images/capa-torcedor-raiz.webp" alt="" width={540} height={360} fetchPriority="low" decoding="async" />
                </div>
                <div className="carta atras" style={{ '--x': '56%', '--y': '4%', '--r': '9deg', '--z': 2, '--d': '-2.4s' } as CSSProperties}>
                  <img src="/images/capa-paixao-eterna.webp" alt="" width={540} height={360} fetchPriority="low" decoding="async" />
                </div>
                <div className="carta frente" style={{ '--x': '0%', '--y': '6%', '--r': '0deg', '--z': 3, '--d': '0s' } as CSSProperties}>
                  <img src="/images/capa-classico.webp" alt="" width={540} height={360} fetchPriority="high" />
                </div>
              </div>
              <p className="stg texto explica" style={atraso(4)}>
                Responde a 3 perguntas rápidas, descobre o teu <b>ADN Encarnado</b> e vê o teu certificado
                exclusivo de Benfiquista, com o teu nome.
                {variante === 'B' && <> Por apenas <b>{CONFIG.preco}</b>.</>}
              </p>
              <div className="stg" style={atraso(5)}>
                <button className="botao brilho" onClick={() => { registrar('quiz_iniciado'); irPara(2) }}>
                  FAZER O TESTE GRÁTIS{' '}<span className="seta" aria-hidden="true">→</span>
                </button>
              </div>
              <p className="stg nota" style={atraso(6)}>⏱️ 3 perguntas · menos de 1 minuto</p>
            </section>
          )}

          {/* ── ETAPAS 2, 3 e 4: as três perguntas ── */}
          {!revelando && etapa >= 2 && etapa <= 4 && (() => {
            const indice = etapa - 2
            const q = PERGUNTAS[indice]
            return (
              <section className={classeEtapa} key={`e${etapa}`}>
                <h2 className="stg pergunta" style={atraso(0)} ref={titulo} tabIndex={-1}>{q.titulo}</h2>
                <p className="stg subtitulo" style={atraso(1)}>{q.subtitulo}</p>
                {q.imagem && (
                  <div className="stg foto-caixa" style={atraso(2)}>
                    <img className="foto-etapa" src={q.imagem} alt="" width={800} height={450} />
                  </div>
                )}
                <div className="opcoes" role="group" aria-label={q.titulo}>
                  {q.respostas.map((r, i) => {
                    const marcada = respostas[indice] === r.texto
                    return (
                      <button
                        key={r.texto}
                        className={`stg opcao ${marcada ? 'marcada' : ''}`}
                        style={atraso(3 + i)}
                        aria-pressed={marcada}
                        onClick={() => responder(indice, r)}
                      >
                        <span className="opcao-icone" aria-hidden="true">{r.icone}</span>
                        <span className="opcao-texto">{r.texto}</span>
                        <span className="opcao-check" aria-hidden="true">
                          <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                        </span>
                      </button>
                    )
                  })}
                </div>
                {indice === 2 && <p className="stg dica" style={atraso(7)}>Toca na frase para revelares o teu ADN Encarnado</p>}
              </section>
            )
          })()}

          {/* ── ETAPA 5: Resultado e nome ── */}
          {!revelando && etapa === 5 && (
            <section className={`${classeEtapa} resultado`} key="e5">
              <style>{`
                .selo-resultado.com-arte { width: 210px; height: 240px; margin: 0 auto 8px; }
                .selo-resultado.com-arte .selo-desenhado { position: relative; display: block; margin: 20px auto 0; animation: selo 0.9s var(--mola) both 0.1s; filter: drop-shadow(0 12px 28px rgba(0,0,0,.5)); }
                .selo-resultado.com-arte img { position: relative; width: 100%; height: 100%; object-fit: contain;
                  animation: selo 0.9s var(--mola) both 0.1s; filter: drop-shadow(0 12px 28px rgba(0,0,0,.5)); }
                @media (max-width: 370px) { .selo-resultado.com-arte { width: 180px; height: 205px; } }
              `}</style>
              <div className="selo-resultado com-arte">
                <span className="selo-brilho" aria-hidden="true" />
                {SELO_RESULTADO
                  ? <img src={SELO_RESULTADO} alt="Selo Benfiquista de Gema" width={456} height={520} fetchPriority="high" />
                  : <SeloDna tamanho={200} className="selo-desenhado" />}
              </div>
              <h2 className="stg titulo-resultado" style={atraso(0)} ref={titulo} tabIndex={-1}>
                Benfiquista de Gema
                {origem && <span>{origem.titulo}</span>}
              </h2>
              {origem && lealdade && lema && (
                <div className="stg perfil" style={atraso(1)}>
                  <p>{origem.frase} {lealdade.frase}</p>
                  <p>O teu lema é “{lema.texto.replace(/[.!]$/, '')}”.</p>
                </div>
              )}
              <ul className="stg conquistas-resumo" style={atraso(2)} aria-label="As tuas conquistas">
                {[
                  { rotulo: 'Origem', r: origem },
                  { rotulo: 'Lealdade', r: lealdade },
                  { rotulo: 'Lema', r: lema },
                ].map(({ rotulo, r }) => r && (
                  <li key={rotulo} className="atributo">
                    <span aria-hidden="true">{r.icone}</span>
                    <small>{rotulo}</small>
                    <strong>{r.conquista}</strong>
                  </li>
                ))}
              </ul>

              <div className="stg caixa-nome" style={atraso(3)}>
                <label htmlFor="nome">Que nome queres no teu certificado?</label>
                <input
                  id="nome"
                  ref={campoNome}
                  value={nome}
                  onChange={(e) => { setNome(e.target.value); if (erroNome) setErroNome('') }}
                  onKeyDown={(e) => e.key === 'Enter' && confirmarNome()}
                  placeholder="Escreve o teu nome completo"
                  maxLength={50}
                  autoComplete="name"
                  autoCapitalize="words"
                  enterKeyHint="go"
                  aria-invalid={!!erroNome}
                  aria-describedby={erroNome ? 'erro-nome' : 'dica-nome'}
                />
                {erroNome && <p className="erro" id="erro-nome">{erroNome}</p>}
                <p className="aviso-modelos" id="dica-nome">✓ 4 modelos exclusivos para escolheres na próxima etapa.</p>
              </div>
              <div className="stg" style={atraso(4)}>
                <style>{`
                  .aviso-modelos { margin-top: 10px; font-size: 14px; font-weight: 800; color: #b0102a; }
                `}</style>
                <button className="botao brilho" onClick={confirmarNome}>
                  PERSONALIZAR O MEU CERTIFICADO{' '}<span className="seta" aria-hidden="true">→</span>
                </button>
              </div>
            </section>
          )}

          {/* ── ETAPA 6: Escolha do modelo ── */}
          {!revelando && !carregandoNatal && etapa === 6 && (
            <section className={classeEtapa} key="e6">
              <h2 className="stg pergunta" style={atraso(0)} ref={titulo} tabIndex={-1}>Uma paixão. Quatro formas de a eternizar.</h2>
              <p className="stg subtitulo" style={atraso(1)}>Toca no modelo que mais combina com a tua história. Usa a lupa para ver de perto.</p>
              <div className="modelos" role="radiogroup" aria-label="Modelos de certificado">
                {MODELOS.map((m, i) => {
                  const marcado = modelo === m.id
                  return (
                    <div key={m.id} className={`stg modelo ${marcado ? 'marcado' : ''}`} style={atraso(2 + i)}>
                      {m.id === recomendado && <span className="recomendado">Combina contigo</span>}
                      <button
                        className="modelo-area"
                        role="radio"
                        aria-checked={marcado}
                        onClick={() => setModelo(m.id)}
                        aria-label={`Modelo ${m.numero}, ${m.nome}. ${m.descricao}${m.id === recomendado ? ' Combina contigo.' : ''}`}
                      >
                        <div className="moldura-previa">
                          <CertificadoCanvas modelo={m} nome={nome} largura={960} />
                        </div>
                        <div className="info-modelo">
                          <span className="numero">{m.numero}</span>
                          <div>
                            <strong>{m.nome}</strong>
                            <small>{m.descricao}</small>
                          </div>
                          <span className="check" aria-hidden="true">
                            <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                          </span>
                        </div>
                      </button>
                      <button className="ampliar" onClick={(e) => abrirZoom(m.id, e.currentTarget)} aria-label={`Ampliar modelo ${m.nome}`} aria-haspopup="dialog">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5M10.5 8v5M8 10.5h5" /></svg>
                      </button>
                    </div>
                  )
                })}
              </div>
              {/* barra contextual: aparece o caminho assim que escolhe */}
              <div className={`rodape-fixo ${modelo ? 'com-escolha' : ''}`}>
                <button className="botao" disabled={!modelo || salvando} onClick={() => confirmarModelo()}>
                  {salvando
                    ? 'PREPARANDO...'
                    : modeloEscolhido
                      ? <>CONTINUAR COM {modeloEscolhido.nome.toUpperCase()}{' '}<span className="seta" aria-hidden="true">→</span></>
                      : 'TOCA NUM MODELO ACIMA'}
                </button>
              </div>
            </section>
          )}

          {/* ── ETAPA 7: Oferta final (compacta) ── */}
          {!revelando && !carregandoNatal && etapa === 7 && modeloEscolhido && (
            <section className="etapa entrando frente oferta-final" key="e7">
              {/* 1. Certificado: o protagonista */}
              <div className="of-certificado">
                <CertificadoCanvas modelo={modeloEscolhido} nome={nome} largura={1200} onImagem={setImagemOferta} />
              </div>

              {/* 2. Headline */}
              <h2 className="of-titulo" ref={titulo} tabIndex={-1}>
                PARABÉNS, BENFIQUISTA!
                <span>O teu certificado está pronto!</span>
              </h2>

              {/* 3. Preço (destaque) */}
              <style>{`
                .of-preco { position: relative; margin: 8px 0 14px; padding: 14px 12px 16px; border-radius: 18px;
                  background: radial-gradient(ellipse at 50% 0%, rgba(229,195,103,.22), rgba(229,195,103,.05) 70%);
                  border: 2px solid rgba(229,195,103,.75); box-shadow: 0 0 28px rgba(229,195,103,.18), inset 0 1px 0 rgba(255,255,255,.12); }
                .of-de { font-size: 16px; }
                .of-de s { color: #e9b0aa; text-decoration-color: #ff6b5e; text-decoration-thickness: 2.5px; }
                .of-por strong { font-size: 64px; line-height: 1;
                  background: linear-gradient(180deg, #fff6d2 0%, #f3d77f 45%, #c99a2e 100%);
                  -webkit-background-clip: text; background-clip: text; color: transparent;
                  filter: drop-shadow(0 4px 14px rgba(229,195,103,.35)); text-shadow: none; }
                .of-selo { position: absolute; top: -12px; right: 12px; transform: rotate(6deg); padding: 7px 10px;
                  background: #e23d3d; color: #fff; font-size: 15px; box-shadow: 0 6px 14px rgba(0,0,0,.35); }
                .of-promo { border-color: rgba(229,195,103,.6); }
                .of-expira { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
                .contador-tempo { font-size: 18px; padding: 5px 10px; margin-left: 0; border: 1px solid rgba(229,195,103,.5); }
                @media (max-width: 370px) { .of-por strong { font-size: 54px; } }
              `}</style>
              <div className="of-preco">
                {precoDe ? (
                  <>
                    <p className="of-de">De <s>{reais(precoDe)}</s> por apenas</p>
                    <div className="of-por">
                      <strong>{CONFIG.preco}</strong>
                      <span className="of-selo">{desconto}% OFF</span>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="of-de">Pagamento único</p>
                    <div className="of-por"><strong>{CONFIG.preco}</strong></div>
                  </>
                )}
              </div>

              {/* 4. Promoção comemorativa (só com preço de referência real e data real de fim) */}
              {precoDe && fimPromo && (
                <div className="of-promo">
                  <p>🏆 {CONFIG.promocao.texto.replace('{desconto}', String(desconto))}</p>
                  <p className="of-expira">
                    <span>⏳ Condição especial de hoje · Termina em:</span> <Contador fim={fimPromo} onExpirar={() => setFimPromo(fimDeHojeBrasil())} />
                  </p>
                </div>
              )}

              {/* 5. O que vais receber */}
              <div className="of-lista">
                <p className="of-lista-titulo">O que vais receber:</p>
                <ul>
                  <li>Certificado personalizado com o teu nome.</li>
                  <li>Ficheiro digital em alta qualidade, pronto para imprimir e emoldurar.</li>
                  <li>Numeração comemorativa individual.</li>
                  {comSorteio && <li>Participação no sorteio, conforme regulamento.</li>}
                </ul>
              </div>

              {/* 6. Sorteio (só com autorização e regulamento) */}
              {comSorteio && (
                <div className="of-natal">
                  <p className="of-natal-titulo">🎁 Também te podes habilitar a:</p>
                  <div className="of-natal-premios">
                    <figure>
                      <img src="/images/premio-camisa.webp" alt="Prémio 1" width={800} height={600} loading="lazy" />
                      <figcaption>Prémio 1</figcaption>
                    </figure>
                    <span className="of-mais" aria-hidden="true">+</span>
                    <figure>
                      <img src="/images/premio-kit.webp" alt="Prémio 2" width={800} height={600} loading="lazy" />
                      <figcaption>Prémio 2</figcaption>
                    </figure>
                  </div>
                  {(CONFIG.sorteio.certificadoAutorizacao || CONFIG.sorteio.regulamentoUrl) && (
                    <p className="of-natal-legal">
                      {CONFIG.sorteio.certificadoAutorizacao}
                      {CONFIG.sorteio.certificadoAutorizacao && CONFIG.sorteio.regulamentoUrl ? ' · ' : ''}
                      {CONFIG.sorteio.regulamentoUrl && (
                        <a href={CONFIG.sorteio.regulamentoUrl} target="_blank" rel="noopener noreferrer">Ver regulamento e condições</a>
                      )}
                    </p>
                  )}
                </div>
              )}

              {/* 7. Entrega */}
              <p className="of-entrega">
                📩 Recebe o teu certificado personalizado{comSorteio ? ' e todas as informações do sorteio' : ''} diretamente no teu e-mail.
              </p>

              {/* 8. Botão principal */}
              <button className="of-cta" onClick={comprar} disabled={indoCheckout} aria-busy={indoCheckout}>
                {indoCheckout ? 'A ABRIR O PAGAMENTO...' : 'RECEBER O MEU CERTIFICADO 🏆'}
              </button>
              <p className="of-seguro">🔒 Pagamento seguro • Entrega digital</p>

              {/* 9. Secundário */}
              <button className="of-secundario" onClick={() => irPara(6)}>Escolher outro modelo</button>

              <p className="of-rodape">
                Produto digital, comemorativo e independente, sem qualquer ligação oficial ao Sport Lisboa e Benfica.{' '}
                <a href="/privacidade" style={{ color: 'inherit' }}>Política de privacidade</a>
              </p>
            </section>
          )}
        </main>
      </div>

      {/* ── Modelo ampliado (fora do conteúdo inerte) ── */}
      {modeloZoom && (
        <div className="zoom" onClick={fecharZoom}>
          <div
            className="zoom-caixa"
            ref={dialogo}
            role="dialog"
            aria-modal="true"
            aria-labelledby="zoom-titulo"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={tecladoNoDialogo}
          >
            <div className="zoom-topo">
              <div>
                <small>MODELO {modeloZoom.numero}</small>
                <strong id="zoom-titulo">{modeloZoom.nome}</strong>
              </div>
              <button className="zoom-fechar" onClick={fecharZoom} aria-label="Fechar">✕</button>
            </div>
            <div className="zoom-cert">
              <CertificadoCanvas modelo={modeloZoom} nome={nome} largura={1200} />
            </div>
            <p className="zoom-dica">Dica: roda o telemóvel para veres ainda maior</p>
            <button className="botao" disabled={salvando} onClick={() => confirmarModelo(modeloZoom.id)}>
              {salvando ? 'PREPARANDO...' : <>CONTINUAR COM ESTE MODELO{' '}<span className="seta" aria-hidden="true">→</span></>}
            </button>
            <button className="link zoom-voltar" onClick={fecharZoom}>Ver os outros modelos</button>
          </div>
        </div>
      )}
    </>
  )
}