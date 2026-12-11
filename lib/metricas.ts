// Métricas do funil, guardadas no próprio Redis do projeto.
// Cada evento conta 1 vez por sessão. Nada de nome ou dado pessoal aqui:
// só o nome do evento, a sessão (código aleatório), a variante e o dia.
import * as banco from './banco'

export const EVENTOS = [
  'visita',
  'quiz_iniciado',
  'pergunta_1',
  'pergunta_2',
  'pergunta_3',
  'resultado_visto',
  'nome_validado',
  'modelo_escolhido',
  'oferta_vista',
  'clique_cta',
  'checkout_iniciado', // vem da Absolen (pedido criado / PIX gerado), não do clique
  'compra_confirmada', // vem da Absolen (pedido pago)
] as const

export type Evento = (typeof EVENTOS)[number]
export const VARIANTES = ['padrao', 'A', 'B'] as const
export type VarianteMetrica = (typeof VARIANTES)[number]

const NOVENTA_DIAS = 60 * 60 * 24 * 90
const DOIS_DIAS = 60 * 60 * 48

export function diaBrasil(d = new Date()): string {
  // AAAA-MM-DD no horário de Brasília
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
}

export function eventoValido(e: unknown): e is Evento {
  return typeof e === 'string' && (EVENTOS as readonly string[]).includes(e)
}
export function varianteValida(v: unknown): v is VarianteMetrica {
  return typeof v === 'string' && (VARIANTES as readonly string[]).includes(v)
}
export function sessaoValida(s: unknown): s is string {
  return typeof s === 'string' && /^s_[a-z0-9]{12}$/.test(s)
}

export async function registrarMetrica(evento: Evento, sessao: string, variante: VarianteMetrica, ms?: number): Promise<boolean> {
  const primeira = await banco.gravarSeNaoExiste(`ev:${sessao}:${evento}`, 1, DOIS_DIAS)
  if (!primeira) return false
  const dia = diaBrasil()
  await banco.somar(`met:${dia}:${variante}:${evento}`, NOVENTA_DIAS)
  if (evento === 'resultado_visto' && typeof ms === 'number' && ms > 0 && ms < 120000) {
    await banco.somarValor(`met:${dia}:${variante}:tempo_resultado:soma`, Math.round(ms), NOVENTA_DIAS)
    await banco.somar(`met:${dia}:${variante}:tempo_resultado:qtd`, NOVENTA_DIAS)
  }
  return true
}

type Resumo = Record<string, number | string | null>

export async function resumo(dias: number) {
  const hoje = new Date()
  const lista = Array.from({ length: dias }, (_, i) => diaBrasil(new Date(hoje.getTime() - i * 86400000)))
  const saida: Record<string, Resumo> = {}
  for (const v of VARIANTES) {
    const c: Record<string, number> = {}
    let soma = 0
    let qtd = 0
    for (const dia of lista) {
      for (const e of EVENTOS) c[e] = (c[e] || 0) + Number((await banco.ler(`met:${dia}:${v}:${e}`)) || 0)
      soma += Number((await banco.ler(`met:${dia}:${v}:tempo_resultado:soma`)) || 0)
      qtd += Number((await banco.ler(`met:${dia}:${v}:tempo_resultado:qtd`)) || 0)
    }
    if (!c.visita && !c.quiz_iniciado && !c.compra_confirmada) continue
    const taxa = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : null)
    const r: Resumo = { ...c }
    r['compra_por_visita'] = taxa(c.compra_confirmada, c.visita)
    r['compra_por_quiz_iniciado'] = taxa(c.compra_confirmada, c.quiz_iniciado)
    r['clique_que_virou_checkout'] = taxa(c.checkout_iniciado, c.clique_cta)
    r['tempo_medio_3a_resposta_ao_resultado_ms'] = qtd ? Math.round(soma / qtd) : null
    // abandono entre etapas consecutivas (quanto se perdeu de uma para a outra)
    const passos = EVENTOS
    for (let i = 1; i < passos.length; i++) {
      const antes = c[passos[i - 1]]
      if (antes) r[`abandono_${passos[i - 1]}_para_${passos[i]}`] = `${(((antes - c[passos[i]]) / antes) * 100).toFixed(1)}%`
    }
    saida[v] = r
  }
  return { periodo: `${lista[lista.length - 1]} a ${lista[0]}`, variantes: saida }
}
