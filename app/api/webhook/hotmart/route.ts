// Webhook da Hotmart (versão 2.0.0): avisa quando uma compra é aprovada, reembolsada etc.
// URL a cadastrar na Hotmart (Ferramentas > Webhook):  https://SEU-SITE/api/webhook/hotmart
// Eventos a marcar: Compra aprovada, Compra completa, Compra reembolsada, Chargeback,
// Compra cancelada e Aguardando pagamento (boleto/Multibanco impresso).
// Segurança: a Hotmart manda o "hottok" no cabeçalho X-HOTMART-HOTTOK. Cole o mesmo
// valor na variável HOTMART_HOTTOK da Vercel.
//
// Order bumps: na Hotmart cada bump chega como uma compra separada (outra transação),
// com data.purchase.order_bump.parent_purchase_transaction = transação do produto principal.
// Este código liga o bump à compra principal, chegue antes ou depois dela.
// Quem é bump é descoberto pelo id do produto na Hotmart (variáveis abaixo) ou pelo nome.
//   HOTMART_PRODUTO_RG       id(s) do bump do Cartão de Adepto
//   HOTMART_PRODUTO_COLECAO  id(s) do bump da Coleção dos 4 certificados
//   HOTMART_PRODUTO_PACOTE   id(s) do bump "leve todos" (libera Cartão + Coleção)
// (vários ids separados por vírgula). Sem as variáveis, vale o nome do produto.
import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import * as banco from '@/lib/banco'
import {
  completarComLead, criarEntregaDaVenda, enviarEmailEntrega, guardarTelefone, lerEntrega, lerLead,
  liberarExtras, revogarVenda, type Entrega,
} from '@/lib/entrega'
import { registrarMetrica, sessaoValida, varianteValida } from '@/lib/metricas'

export const runtime = 'nodejs'
export const maxDuration = 60

type Obj = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
type Tipo = 'principal' | 'rg' | 'colecao' | 'pacote' | 'outro_bump'

const DIAS_3 = 60 * 60 * 24 * 3

function ids(variavel: string): string[] {
  return String(process.env[variavel] || '').split(',').map((s) => s.trim()).filter(Boolean)
}

function semAcento(t: string) {
  return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

function tipoDoProduto(id: string, nome: string, ehBump: boolean): Tipo {
  if (ids('HOTMART_PRODUTO_PACOTE').includes(id)) return 'pacote'
  if (ids('HOTMART_PRODUTO_RG').includes(id)) return 'rg'
  if (ids('HOTMART_PRODUTO_COLECAO').includes(id)) return 'colecao'
  const n = semAcento(nome)
  if (/leve todos|levar todos|todos os itens|pacote completo/.test(n)) return 'pacote'
  if (/cartao de adepto|\brg\b/.test(n)) return 'rg'
  if (/colecao/.test(n)) return 'colecao'
  return ehBump ? 'outro_bump' : 'principal'
}

function hottokConfere(req: NextRequest, corpo: Obj): boolean {
  const esperado = process.env.HOTMART_HOTTOK || ''
  if (!esperado) return true // sem hottok configurado: aceita (só para testes)
  const recebido = req.headers.get('x-hotmart-hottok') || String(corpo?.hottok || '') || req.nextUrl.searchParams.get('hottok') || ''
  const a = crypto.createHash('sha256').update(recebido).digest()
  const b = crypto.createHash('sha256').update(esperado).digest()
  return crypto.timingSafeEqual(a, b)
}

function tipoDoEvento(evento: string, status: string): 'pago' | 'reembolso' | 'pendente' | 'outro' {
  const e = `${evento} ${status}`.toUpperCase()
  if (/REFUND|CHARGEBACK|CANCEL/.test(e)) return 'reembolso'
  if (/PURCHASE_APPROVED|PURCHASE_COMPLETE|\bAPPROVED\b|\bCOMPLETED?\b/.test(e)) return 'pago'
  if (/BILLET_PRINTED|WAITING|DELAYED|PRINTED/.test(e)) return 'pendente'
  return 'outro'
}

async function metricaDoLead(leadId: string | null, evento: 'checkout_iniciado' | 'compra_confirmada') {
  try {
    const lead = leadId ? await lerLead(leadId) : null
    if (!lead || !sessaoValida(lead.sessao)) return
    await registrarMetrica(evento, lead.sessao, varianteValida(lead.variante) ? lead.variante : 'padrao')
  } catch (e) {
    console.error('métrica do webhook:', e)
  }
}

// Extras (Cartão/Coleção) que chegaram antes da compra principal ficam guardados aqui
async function extrasPendentes(transacaoPrincipal: string) {
  const v = await banco.ler<{ rg?: boolean; colecao?: boolean }>(`hotmart:extras:${transacaoPrincipal}`)
  return v || {}
}

function extrasDoTipo(t: Tipo) {
  return { rg: t === 'rg' || t === 'pacote', colecao: t === 'colecao' || t === 'pacote' }
}

// Conferência: GET /api/webhook/hotmart?hottok=SEU_HOTTOK mostra os últimos avisos recebidos
export async function GET(req: NextRequest) {
  const esperado = process.env.HOTMART_HOTTOK
  if (!esperado || req.nextUrl.searchParams.get('hottok') !== esperado) {
    return NextResponse.json({ erro: 'não autorizado' }, { status: 401 })
  }
  return NextResponse.json(await banco.lerLista('webhook:log', 30), { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: NextRequest) {
  const bruto = await req.text()
  let corpo: Obj
  try { corpo = JSON.parse(bruto) } catch { return NextResponse.json({ erro: 'JSON inválido' }, { status: 400 }) }
  if (!hottokConfere(req, corpo)) return NextResponse.json({ erro: 'não autorizado' }, { status: 401 })

  await banco.guardarNaLista('webhook:log', JSON.stringify({ recebidoEm: new Date().toISOString(), corpo }), 30)

  const d: Obj = corpo.data || {}
  const compra: Obj = d.purchase || {}
  const comprador: Obj = d.buyer || {}
  const produto: Obj = d.product || {}
  const transacao = String(compra.transaction || '')
  if (!transacao) return NextResponse.json({ ok: true, acao: 'ignorado (sem transação)' })

  const bump: Obj = compra.order_bump || {}
  const pai = bump.is_order_bump ? String(bump.parent_purchase_transaction || '') : ''
  const tipoProduto = tipoDoProduto(String(produto.id ?? ''), String(produto.name || ''), !!pai)
  const tipo = tipoDoEvento(String(corpo.event || ''), String(compra.status || ''))

  const email = String(comprador.email || '').toLowerCase().trim()
  const telefone = String(comprador.checkout_phone || comprador.phone || comprador.cellphone || '').replace(/\D/g, '')
  const nomeComprador = String(comprador.name || '')
  const origem: Obj = compra.origin || {}
  let leadId = (String(origem.src || origem.sck || '').match(/dna_[a-z0-9]{12}/) || bruto.match(/dna_[a-z0-9]{12}/) || [null])[0]
  const chaveEmailLead = email ? `email-lead:${email}` : ''

  try {
    // ── Bump (Cartão de Adepto, Coleção, pacote) ──────────────
    if (pai && tipoProduto !== 'principal') {
      if (tipoProduto === 'outro_bump') return NextResponse.json({ ok: true, acao: 'bump sem entrega no site' })
      const extras = extrasDoTipo(tipoProduto)
      const vendaPai = `hotmart_${pai}`

      if (tipo === 'reembolso') {
        // tira só o extra reembolsado
        const token = await banco.ler<string>(`venda:${vendaPai}`)
        const e = token ? await lerEntrega(token) : null
        if (e) {
          if (extras.rg) e.rg = false
          if (extras.colecao) e.colecao = false
          await banco.gravar(`entrega:${e.token}`, e)
        }
        return NextResponse.json({ ok: true, acao: 'extra retirado' })
      }
      if (tipo !== 'pago') return NextResponse.json({ ok: true, acao: 'ignorado' })

      const antes = await extrasPendentes(pai)
      await banco.gravar(`hotmart:extras:${pai}`, { rg: antes.rg || extras.rg, colecao: antes.colecao || extras.colecao }, DIAS_3)
      const atualizada = await liberarExtras(vendaPai, extras)
      if (atualizada) await enviarEmailEntrega(atualizada)
      return NextResponse.json({ ok: true, acao: atualizada ? 'extra liberado' : 'extra guardado até chegar a compra principal', extras })
    }

    // ── Compra principal ───────────────────────────────────────
    const vendaId = `hotmart_${transacao}`
    if (tipo === 'reembolso') {
      const ok = await revogarVenda(vendaId)
      return NextResponse.json({ ok: true, acao: ok ? 'revogado' : 'venda não encontrada' })
    }
    if (tipo === 'pendente') {
      await metricaDoLead(leadId, 'checkout_iniciado')
      if (leadId && chaveEmailLead) await banco.gravar(chaveEmailLead, leadId, DIAS_3)
      return NextResponse.json({ ok: true, acao: 'checkout iniciado registado' })
    }
    if (tipo !== 'pago') return NextResponse.json({ ok: true, acao: 'ignorado' })
    if (!email) return NextResponse.json({ erro: 'compra sem e-mail' }, { status: 400 })

    if (!leadId && chaveEmailLead) leadId = await banco.ler<string>(chaveEmailLead)
    await metricaDoLead(leadId, 'checkout_iniciado')
    await metricaDoLead(leadId, 'compra_confirmada')

    const pendentes = await extrasPendentes(transacao)
    const { entrega, nova } = await criarEntregaDaVenda({
      vendaId, email, leadId, telefone, nomeComprador,
      rg: !!pendentes.rg, colecao: !!pendentes.colecao,
    })
    let paraEnviar: Entrega | null = nova ? entrega : null
    if (!nova) {
      await guardarTelefone(vendaId, telefone)
      const completada = leadId ? await completarComLead(vendaId, leadId, nomeComprador) : null
      paraEnviar = completada
    }
    // bump que chegou enquanto esta compra era criada
    const depois = await extrasPendentes(transacao)
    if (depois.rg || depois.colecao) {
      const comExtras = await liberarExtras(vendaId, depois)
      if (comExtras) paraEnviar = comExtras
    }
    if (paraEnviar) await enviarEmailEntrega(paraEnviar)
    const final = (await lerEntrega(entrega.token)) || entrega
    return NextResponse.json({ ok: true, entrega: final.token, status: final.status, nova, rg: !!final.rg, colecao: !!final.colecao })
  } catch (e) {
    console.error('Erro no webhook Hotmart:', e)
    return NextResponse.json({ erro: 'falha ao processar' }, { status: 500 }) // 500 = a Hotmart tenta de novo
  }
}
