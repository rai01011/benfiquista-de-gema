// Dados do Cartão de Adepto (o "RG" do ADN Encarnado) usados no site e no servidor (sem sharp aqui, pode ir pro navegador).

// Mesmas frases da pergunta 3 do quiz
export const LEMAS_RG = [
  'E pluribus unum!',
  'Uma paixão que passa de pais para filhos.',
  'Nunca desisto do meu Glorioso.',
  'Benfica, a minha vida, a minha história, o meu amor!',
]

export const ANO_FUNDACAO = 1904 // fundação do Benfica

export function formatarRegistro(numero: number): string {
  return `ENC-${String(numero).padStart(6, '0')}`
}

export function anoValido(ano: string, anoAtual: number): boolean {
  const n = Number(ano)
  return /^\d{4}$/.test(ano) && n >= ANO_FUNDACAO && n <= anoAtual
}
