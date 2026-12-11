// ─────────────────────────────────────────────────────────────
// OS MODELOS DE CERTIFICADO
// Cada modelo = uma arte em assets/modelos + onde escrever cada campo.
// Posições em pixels na arte original (1536 x 1024):
//   x, y = centro do texto | largura = espaço máximo | tamanho = fonte máxima
// Se o texto for longo, a fonte diminui sozinha até caber na largura.
//   partes  = (só na data) centro de cada espaço ___/___/____ da arte:
//             o dia, o mês e o ano entram cada um no seu espaço.
//   prefixo = texto antes do valor (ex.: 'Nº ' nas artes sem o rótulo "Nº da Edição").
// ─────────────────────────────────────────────────────────────

export type Campo = { x: number; y: number; largura: number; tamanho: number; partes?: number[]; prefixo?: string }

export type Modelo = {
  id: string
  numero: string
  nome: string
  descricao: string
  arquivo: string
  cor: string
  campos: { nome: Campo; data: Campo; edicao: Campo }
}

export const LARGURA_ARTE = 1536
export const ALTURA_ARTE = 1024

export const MODELOS: Modelo[] = [
  {
    id: 'classico',
    numero: '01',
    nome: 'Benfiquista de Gema',
    descricao: 'O clássico, com a águia e o "Carrega Benfica!".',
    arquivo: 'classico.webp',
    cor: '#1c0a0c',
    campos: {
      nome: { x: 782, y: 446, largura: 700, tamanho: 56 },
      data: { x: 290, y: 934, largura: 60, tamanho: 28, partes: [185, 272, 390] },
      edicao: { x: 1314, y: 912, largura: 160, tamanho: 32 },
    },
  },
  {
    id: 'campeao-2026',
    numero: '02',
    nome: 'Glorioso para Sempre',
    descricao: 'Para quem vive cada jogo na Luz.',
    arquivo: 'campeao-2026.webp',
    cor: '#1c0a0c',
    campos: {
      nome: { x: 768, y: 581, largura: 820, tamanho: 60 },
      data: { x: 335, y: 859, largura: 60, tamanho: 28, partes: [243, 333, 435] },
      edicao: { x: 1187, y: 862, largura: 160, tamanho: 34 },
    },
  },
  {
    id: 'paixao-eterna',
    numero: '03',
    nome: 'E Pluribus Unum',
    descricao: 'Parte desta grande família, em todos os momentos.',
    arquivo: 'paixao-eterna.webp',
    cor: '#1c0a0c',
    campos: {
      nome: { x: 767, y: 638, largura: 780, tamanho: 60 },
      data: { x: 290, y: 898, largura: 55, tamanho: 26, partes: [215, 286, 378] },
      edicao: { x: 1295, y: 874, largura: 145, tamanho: 30 },
    },
  },
  {
    id: 'torcedor-raiz',
    numero: '04',
    nome: 'Alma e Coração',
    descricao: 'Nas vitórias, nas derrotas e em qualquer lugar do mundo.',
    arquivo: 'torcedor-raiz.webp',
    cor: '#1c0a0c',
    campos: {
      nome: { x: 755, y: 648, largura: 860, tamanho: 62 },
      data: { x: 320, y: 945, largura: 66, tamanho: 26, partes: [223, 312, 432] },
      edicao: { x: 1297, y: 928, largura: 145, tamanho: 30 },
    },
  },
]

// Divide um campo em pedaços: a data vira dia, mês e ano (um em cada espaço da arte)
export function pedacosDoCampo(texto: string, campo: Campo): { texto: string; campo: Campo }[] {
  if (!texto) return []
  if (campo.partes && campo.partes.length) {
    const partes = texto.split('/')
    if (partes.length === campo.partes.length) {
      return partes.map((t, i) => ({ texto: t, campo: { ...campo, x: campo.partes![i], partes: undefined } }))
    }
  }
  return [{ texto: (campo.prefixo || '') + texto, campo }]
}

export function acharModelo(id: string | null | undefined): Modelo | undefined {
  return MODELOS.find((m) => m.id === id)
}