# ADN Encarnado (Benfica · Portugal · Hotmart)

Mesmo funil do DNA Rubro-Negro, adaptado para Portugal:
textos em português de Portugal, preço em euro, checkout da Hotmart,
aviso de cookies (RGPD) e página de privacidade.

## 1. Variáveis na Vercel

| Variável | O que é |
|---|---|
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Banco (crie um banco novo no Upstash só para este site) |
| `RESEND_API_KEY` | E-mail de entrega |
| `HOTMART_HOTTOK` | O "hottok" da Hotmart (Ferramentas > Webhook) |
| `ADMIN_SENHA` | Senha do painel `/admin` |
| `NEXT_PUBLIC_SITE_URL` | Endereço do site, sem barra no fim |
| `NEXT_PUBLIC_CHECKOUT_URL` | Link do checkout da Hotmart |
| `HOTMART_PRODUTO_RG` | id do produto do bump Cartão de Adepto (opcional) |
| `HOTMART_PRODUTO_COLECAO` | id do produto do bump Coleção (opcional) |
| `HOTMART_PRODUTO_PACOTE` | id do produto do bump "leve todos" (opcional) |

Sem os ids dos bumps, o site reconhece pelo nome do produto
(nome com "Cartão de Adepto", "Coleção" ou "Leve todos").

## 2. Hotmart

- **Webhook** (Ferramentas > Webhook): URL `https://SEU-SITE/api/webhook/hotmart`, versão 2.0.
  Eventos: Compra aprovada, Compra completa, Compra reembolsada, Chargeback,
  Compra cancelada e Aguardando pagamento.
- **Página de obrigado**: `https://SEU-SITE/obrigado`
- **Entrega/área de membros**: link `https://SEU-SITE/meu-certificado`
- O nome do quiz chega pelo parâmetro `src` do link do checkout (a Hotmart devolve no webhook).
- Conferir os últimos avisos recebidos: `https://SEU-SITE/api/webhook/hotmart?hottok=SEU_HOTTOK`

## 3. O que trocar em `lib/config.ts`

Preço (`preco` e `precoValor`), `pixelId` (Meta), `utmifyPixelId`, `emailSuporte`.
Em `app/privacidade/page.tsx`, preencha o `RESPONSAVEL`.

## 4. Imagens (as atuais são provisórias)

| Arquivo | Tamanho | O que é |
|---|---|---|
| `assets/modelos/classico.webp` | 1536 x 1024 | Certificado modelo 01 (Clássico Premium) |
| `assets/modelos/campeao-2026.webp` | 1536 x 1024 | Certificado modelo 02 (Glorioso) |
| `assets/modelos/torcedor-raiz.webp` | 1536 x 1024 | Certificado modelo 03 (Adepto de Gema) |
| `assets/modelos/paixao-eterna.webp` | 1536 x 1024 | Certificado modelo 04 (Paixão Eterna) |
| `public/images/capa-*.webp` | 540 x 360 | Miniaturas dos 4 modelos (leque da 1ª tela) |
| `public/images/benfiquista-de-gema.webp` | quadrado | Selo do resultado |
| `public/images/etapa-2.webp` e `etapa-3.webp` | 800 x 450 | Fotos das perguntas 1 e 2 |
| `assets/rg/frente.webp` e `verso.webp` | 1582 x 994 | Cartão de Adepto (frente e verso) |

Os certificados precisam de espaço em branco para: nome, data (dia/mês/ano) e nº da edição.
Quando as artes chegarem, as posições desses campos são medidas de novo em `lib/modelos.ts`
(e as do cartão em `lib/rg.ts`).
