// API do painel /admin. Toda chamada leva a senha no cabeçalho "x-admin-senha".
// POST { acao: 'entrar' | 'buscar' | 'criar' | 'atualizar' | 'reenviar' | 'manuais', ... }
import { NextRequest, NextResponse } from 'next/server'
import * as banco from '@/lib/banco'
import { atualizar, buscarPorEmail, buscarPorVenda, criarManual, resumoDaEntrega, senhaConfere, ultimosManuais } from '@/lib/admin'
import { enviarEmailEntrega, lerEntrega } from '@/lib/entrega'
import { MODELOS } from '@/lib/modelos'
import { CONFIG } from '@/lib/config'
import { ANO_FUNDACAO, LEMAS_RG } from '@/lib/rgDados'
import { dataHojeBrasil } from '@/lib/certificado'
import { lerDiagnostico } from '@/lib/diagnostico'
import { resumo as resumoFunil } from '@/lib/metricas'

export const runtime = 'nodejs'
export const maxDuration = 60

const SEM_CACHE = { 'Cache-Control': 'no-store' }

function resposta(dados: unknown, status = 200) {
  return NextResponse.json(dados, { status, headers: SEM_CACHE })
}

export async function POST(req: NextRequest) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'sem-ip'
  const bloqueio = `limite:admin:${ip}`
  const erros = Number(await banco.ler<number>(bloqueio)) || 0
  if (erros >= 10) return resposta({ erro: 'Muitas tentativas erradas. Aguarde 1 hora.' }, 429)

  if (!senhaConfere(req.headers.get('x-admin-senha') || '')) {
    await banco.somar(bloqueio, 3600)
    return resposta({ erro: 'Senha errada.' }, 401)
  }

  const c = await req.json().catch(() => ({} as Record<string, unknown>))
  const acao = String(c.acao || '')

  try {
    if (acao === 'entrar') {
      return resposta({
        ok: true,
        oferta: CONFIG.nomeOferta,
        modelos: MODELOS.map((m) => ({ id: m.id, nome: m.nome })),
        lemas: LEMAS_RG,
        anoFundacao: ANO_FUNDACAO,
        hoje: dataHojeBrasil(),
        checkout: CONFIG.checkoutUrl,
        preco: CONFIG.preco,
      })
    }

    if (acao === 'buscar') {
      const q = String(c.q || '').trim()
      if (!q) return resposta({ erro: 'Digite o e-mail ou o id da venda.' }, 400)
      const lista = q.includes('@') ? await buscarPorEmail(q) : [await buscarPorVenda(q)].filter(Boolean)
      return resposta({ entregas: lista.map((e) => resumoDaEntrega(e!)) })
    }

    if (acao === 'criar') {
      const email = String(c.email || '').toLowerCase().trim()
      const telefone = String(c.telefone || '')
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return resposta({ erro: 'Digite um e-mail válido.' }, 400)
      if (telefone.replace(/\D/g, '').length < 4) return resposta({ erro: 'Digite o celular (pelo menos os 4 últimos números).' }, 400)
      const e = await criarManual({
        email,
        telefone,
        nome: String(c.nome || ''),
        modelo: String(c.modelo || ''),
        rg: !!c.rg,
        colecao: !!c.colecao,
      })
      if (c.enviarEmail) await enviarEmailEntrega(e).catch(() => false)
      return resposta({ entrega: resumoDaEntrega(e) })
    }

    if (acao === 'atualizar') {
      const r = await atualizar(String(c.token || ''), (c.mudancas || {}) as Parameters<typeof atualizar>[1])
      if (!r.ok) return resposta({ erro: r.erro }, 400)
      return resposta({ entrega: resumoDaEntrega(r.entrega) })
    }

    if (acao === 'reenviar') {
      const e = await lerEntrega(String(c.token || ''))
      if (!e || e.status === 'revogado') return resposta({ erro: 'Certificado não encontrado ou cancelado.' }, 404)
      const ok = await enviarEmailEntrega(e)
      return resposta(ok ? { ok: true } : { erro: 'O e-mail não saiu (confira o RESEND_API_KEY).' }, ok ? 200 : 500)
    }

    if (acao === 'funil') {
      const dias = Math.min(90, Math.max(1, Number(c.dias) || 7))
      return resposta(await resumoFunil(dias))
    }

    if (acao === 'diagnostico') {
      return resposta(await lerDiagnostico())
    }

    if (acao === 'manuais') {
      return resposta({ entregas: (await ultimosManuais()).map(resumoDaEntrega) })
    }

    return resposta({ erro: 'Ação desconhecida.' }, 400)
  } catch (e) {
    console.error('admin:', e)
    return resposta({ erro: 'Erro no servidor. Tente de novo.' }, 500)
  }
}
