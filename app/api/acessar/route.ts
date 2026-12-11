// Página /meu-certificado: o cliente abre o certificado sem depender do e-mail.
// POST { email, digitos } -> { links: ["/certificado/cert_..."] }
// Trava: e-mail da compra + 4 últimos dígitos do celular informado no checkout.
// Toda tentativa fica registrada (o que foi digitado e por que não entrou) no painel /admin.
import { NextRequest, NextResponse } from 'next/server'
import * as banco from '@/lib/banco'
import { lerEntrega, type Entrega } from '@/lib/entrega'
import { emailsParecidos, registrarTentativa, resumoAparelho, type Tentativa } from '@/lib/diagnostico'

export const runtime = 'nodejs'

async function comprasDoEmail(email: string): Promise<Entrega[]> {
  const tokens = await banco.lerConjunto(`email:${email}`)
  const lista: Entrega[] = []
  for (const t of tokens.slice(0, 10)) {
    const e = await lerEntrega(t)
    if (e) lista.push(e)
  }
  return lista
}

export async function POST(req: NextRequest) {
  const corpo = await req.json().catch(() => ({}))
  const digitado = String(corpo?.email || '')
  let email = digitado.toLowerCase().replace(/\s/g, '')
  const digitos = String(corpo?.digitos || '').replace(/\D/g, '')
  const aparelho = resumoAparelho(req.headers.get('user-agent') || '')
  const anotar = (resultado: Tentativa['resultado'], detalhe?: string) =>
    registrarTentativa({ email: digitado.slice(0, 120), digitos: String(corpo?.digitos || '').slice(0, 12), resultado, detalhe, aparelho })

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    await anotar('email_invalido')
    return NextResponse.json({ codigo: 'email_invalido', erro: 'Escreve o e-mail usado na compra (ex.: oteunome@gmail.com).' }, { status: 400 })
  }
  if (digitos.length !== 4) {
    await anotar('digitos_invalidos')
    return NextResponse.json({ codigo: 'digitos_invalidos', erro: 'Escreve só os 4 últimos números do teu telemóvel.' }, { status: 400 })
  }

  // contra quem tenta adivinhar: só conta ERRO (nunca quem entrou certo).
  // 10 erros de celular no mesmo e-mail em 30 min, ou 80 erros na mesma rede em 1 hora
  // (no 4G muita gente divide o mesmo IP, por isso o limite por rede é alto).
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'sem-ip'
  const chaveEmail = `limite:acessar-erro:${email}`
  const chaveIp = `limite:acessar-erro-ip:${ip}`
  const errosEmail = Number(await banco.ler<number>(chaveEmail)) || 0
  const errosIp = Number(await banco.ler<number>(chaveIp)) || 0
  if (errosEmail >= 10 || errosIp >= 80) {
    await anotar('muitas_tentativas', errosEmail >= 10 ? `${errosEmail} erros neste e-mail` : `${errosIp} erros nesta rede`)
    return NextResponse.json({ codigo: 'muitas_tentativas', erro: 'Muitas tentativas erradas. Aguarde 30 minutos ou chame a gente no WhatsApp abaixo.' }, { status: 429 })
  }
  const errou = async () => {
    await banco.somar(chaveEmail, 1800)
    await banco.somar(chaveIp, 3600)
  }

  let compras = await comprasDoEmail(email)
  let corrigido = ''
  if (!compras.length) {
    // e-mail com erro de digitação comum (gmail.con, hotmal.com...)
    for (const parecido of emailsParecidos(email)) {
      const achadas = await comprasDoEmail(parecido)
      if (achadas.length) { compras = achadas; corrigido = parecido; email = parecido; break }
    }
  }

  if (!compras.length) {
    await banco.somar(chaveIp, 3600)
    await anotar('email_nao_encontrado')
    return NextResponse.json({
      codigo: 'email_nao_encontrado',
      erro: 'Não encontrámos nenhuma compra com esse e-mail. Confirma se o escreveste igual ao do pagamento. Se já pagaste, fala connosco no WhatsApp abaixo.',
    }, { status: 404 })
  }

  const ativas = compras.filter((e) => e.status !== 'revogado')
  if (!ativas.length) {
    await anotar('reembolsado', 'compra reembolsada/cancelada')
    return NextResponse.json({ codigo: 'reembolsado', erro: 'Essa compra foi cancelada ou reembolsada. Se achas que é um engano, fala connosco no WhatsApp abaixo.' }, { status: 404 })
  }

  const certas = ativas.filter((e) => !e.telefone || e.telefone.endsWith(digitos))
  if (!certas.length) {
    const finais = [...new Set(ativas.map((e) => (e.telefone || '').slice(-4)).filter(Boolean))].join(', ')
    await errou()
    await anotar('celular_nao_bate', `cadastrado termina em ${finais}`)
    return NextResponse.json({
      codigo: 'celular_nao_bate',
      erro: 'Encontrámos a tua compra, mas esses 4 números não correspondem ao telemóvel indicado no pagamento. Tenta os 4 últimos números do telemóvel usado na compra.',
    }, { status: 404 })
  }

  await banco.apagar(chaveEmail) // entrou certo: zera os erros desse e-mail
  await anotar(corrigido ? 'email_corrigido' : 'ok', corrigido ? `entrou como ${corrigido}` : undefined)
  return NextResponse.json({ links: certas.map((e) => `/certificado/${e.token}`) })
}
