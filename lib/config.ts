// ─────────────────────────────────────────────────────────────
// CONFIGURAÇÃO DA OFERTA ADN ENCARNADO (Benfica, Portugal)
// Tudo que você vai precisar trocar fica aqui.
// Chaves secretas (Redis, Resend, hottok da Hotmart) ficam nas
// variáveis de ambiente da Vercel, veja o README.
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  nomeOferta: 'ADN Encarnado',
  // Preço que a pessoa paga hoje (tem que ser igual ao da oferta na Hotmart)
  preco: '4,90 €',
  precoValor: 4.9,

  // Link do checkout da Hotmart (cole aqui quando criar o produto, ex.: https://pay.hotmart.com/X12345678Y).
  // O site adiciona sozinho no final: ?src=<código do lead> + as UTMs do anúncio.
  // A Hotmart devolve o "src" no webhook (data.purchase.origin.src), é assim que o nome do quiz chega.
  // Também dá pra definir pela variável NEXT_PUBLIC_CHECKOUT_URL na Vercel.
  checkoutUrl: process.env.NEXT_PUBLIC_CHECKOUT_URL || 'https://pay.hotmart.com/O108916623I',
  // Nome do parâmetro que leva o código do lead até o checkout (na Hotmart é o "src").
  parametroLead: 'src',

  // Meta Pixel (só o número). Vazio = desligado.
  pixelId: '',

  // UTMify: ID do pixel da UTMify. Vazio = desligado.
  utmifyPixelId: '',

  // Número de edição: 0001/2026 (igual ao da arte)
  prefixoEdicao: 'BF',
  digitosEdicao: 4,

  // E-mail de entrega (Resend). O domínio precisa estar verificado no Resend.
  // bluepack.online já tem boa reputação no Resend (domínio novo cai no spam).
  // Dá pra trocar pela Vercel (sem mexer no código): EMAIL_REMETENTE e EMAIL_SUPORTE
  emailRemetente: process.env.EMAIL_REMETENTE || 'ADN Encarnado <certificado@autovitrine.online>',
  emailSuporte: process.env.EMAIL_SUPORTE || 'dnaencarnadosup@gmail.com', // ← confirme / crie este e-mail de suporte
  // WhatsApp do suporte (só números, com código do país). Aparece na área do cliente.
  whatsappSuporte: '558499756318',

  // Endereço do site (sem barra no final). Usado nos links do e-mail.
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',

  // Quantas vezes o cliente pode corrigir o nome depois de pronto
  correcoesPermitidas: 2,

  // ── Promoção comemorativa ──────────────────────────────────
  // "De X € por 4,90 €", o selo de % OFF e o contador só aparecem se precoDe tiver um
  // preço de referência VERDADEIRO (já praticado de facto). null = sem preço riscado.
  // Na UE, preço riscado tem de ser o mais baixo dos últimos 30 dias (Diretiva Omnibus).
  promocao: {
    precoDe: null as number | null,
    fimEm: '' as string, // ex.: '2026-12-31'
    texto: 'Edição especial de Natal: {desconto}% de desconto nesta edição comemorativa!',
  },

  // ── Sorteio (DESLIGADO em Portugal: sorteio precisa de autorização própria) ──
  // ativo = mostra o banner de 10 s no carregamento e a seção dos prêmios na oferta.
  // Número da autorização e link do regulamento aparecem na oferta se preenchidos.
  // Imagens: public/images/natal-banner.webp, premio-camisa.webp e premio-kit.webp
  sorteio: {
    ativo: false,
    certificadoAutorizacao: '', // ex.: 'Certificado de Autorização SPA/MF nº 00.000000/0000'
    regulamentoUrl: '', // link do regulamento
  },

  // ── Experimento comercial (um por vez) ─────────────────────
  // Mostrar o preço já na primeira tela?
  //   'desligado' = ninguém vê o preço na entrada (padrão)
  //   'ab'        = metade vê (variante B), metade não vê (variante A)
  // Compare em /api/metricas: compra por visita e compra por quiz iniciado.
  experimentoPrecoNaEntrada: 'desligado' as 'desligado' | 'ab',

  // GIF da revelação (4 s). Cole só o número do GIF do Tenor:
  // tenor.com/view/nome-do-gif-123456789 → '123456789'. Vazio = selo animado no lugar.
  gifRevelacao: '25628453' as string,
  // Proporção do GIF (largura / altura), pra caixa ficar do tamanho certo, sem faixa.
  // O Tenor mostra no código de incorporação: data-aspect-ratio="0.799197"
  gifProporcao: 1,
}

export const sorteioLiberado = (): boolean => CONFIG.sorteio.ativo

// Fim da promoção: 23:59:59 do dia informado, horário de Lisboa (aprox., UTC+0 no inverno)
export function fimDaPromocao(): number | null {
  const { precoDe, fimEm } = CONFIG.promocao
  if (!precoDe || precoDe <= CONFIG.precoValor || !/^\d{4}-\d{2}-\d{2}$/.test(fimEm)) return null
  return new Date(`${fimEm}T23:59:59.999+00:00`).getTime()
}