// Formatos usados tanto no navegador (prévia em tempo real) quanto no servidor
// (certificado final). Ficam aqui pra os dois saírem sempre iguais.
import { CONFIG } from './config'

// ── Nome ─────────────────────────────────────────────────────
// Mantém letras com acento, nomes compostos, apóstrofos (D'Ávila, D’Ávila) e hífens
// (Ana-Clara). Tira emoji, números e símbolos, junta espaços repetidos e limpa as pontas.
// O que a pessoa digitou fica intacto no campo; isto só vale para o certificado.
export function limparNome(nome: string): string {
  return String(nome || '')
    .normalize('NFC')
    .replace(/[‘ʼ`´]/g, '’') // variações de apóstrofo do teclado do celular
    .replace(/[‐-―]/g, '-') // traços viram hífen
    .replace(/[^\p{L}\p{M}\s'’.-]/gu, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*-\s*/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[\s'’.-]+/, '')
    .replace(/[\s'’-]+$/, '')
    .slice(0, 50)
    .trim()
}

export function nomeValido(nome: string): boolean {
  return (limparNome(nome).match(/\p{L}/gu) || []).length >= 2
}

export function nomeNoCertificado(nome: string): string {
  return limparNome(nome).toLocaleUpperCase('pt-PT')
}

export function primeiroNome(nome: string): string {
  const p = limparNome(nome).split(' ')[0] || ''
  return p.charAt(0).toLocaleUpperCase('pt-PT') + p.slice(1).toLocaleLowerCase('pt-PT')
}

// ── Data e edição ────────────────────────────────────────────
// Sempre no horário de Lisboa (o servidor da Vercel roda em outro fuso).
// (As funções mantêm o nome "Brasil" pra não mexer no resto do código.)
export function dataHojeBrasil(): string {
  return new Intl.DateTimeFormat('pt-PT', {
    timeZone: 'Europe/Lisbon',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date())
}

export function anoBrasil(): number {
  return Number(dataHojeBrasil().slice(-4))
}

export function formatarEdicao(ano: number, numero: number): string {
  return `${String(numero).padStart(CONFIG.digitosEdicao, '0')}/${ano}`
}

// Número que aparece na PRÉVIA (fixo, só ilustrativo). O número de verdade é dado
// quando o pagamento é aprovado. Pra trocar, mude o 1904 abaixo (ano de fundação do Benfica).
export const NUMERO_DA_PREVIA = 1904

export function edicaoDaPrevia(): string {
  return formatarEdicao(anoBrasil(), NUMERO_DA_PREVIA)
}