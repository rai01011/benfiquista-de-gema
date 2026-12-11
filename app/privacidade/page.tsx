// Política de privacidade (RGPD). Preencha o RESPONSÁVEL antes de pôr anúncios no ar.
import { CONFIG } from '@/lib/config'

export const metadata = { title: `Privacidade | ${CONFIG.nomeOferta}` }

const RESPONSAVEL = '[nome ou empresa responsável pelo site]'

export default function Privacidade() {
  return (
    <main className="pagina" style={{ textAlign: 'left', maxWidth: 680 }}>
      <h1 className="pergunta">Política de privacidade</h1>
      <div className="texto" style={{ textAlign: 'left', lineHeight: 1.6 }}>
        <p><b>Quem trata os dados:</b> {RESPONSAVEL}, responsável pelo {CONFIG.nomeOferta}. Contacto: <a className="link" href={`mailto:${CONFIG.emailSuporte}`}>{CONFIG.emailSuporte}</a>.</p>
        <p><b>Que dados recolhemos:</b> o nome que escreves para o certificado, as respostas do teste, e, na compra, o e-mail e o telemóvel indicados no pagamento (o pagamento é feito na Hotmart, que trata os dados de pagamento).</p>
        <p><b>Para quê:</b> gerar e entregar o teu certificado, dar-te acesso à área do adepto e responder a pedidos de suporte. Base legal: execução do contrato de compra.</p>
        <p><b>Cookies de publicidade:</b> só usamos o Pixel da Meta e a UTMify (medição de anúncios) se carregares em &quot;Aceitar&quot; no aviso de cookies. Podes mudar de ideia limpando os dados do site no teu navegador.</p>
        <p><b>Durante quanto tempo:</b> guardamos os dados do certificado enquanto o acesso estiver disponível e no máximo 2 anos, salvo obrigação legal.</p>
        <p><b>Os teus direitos:</b> podes pedir acesso, correção ou eliminação dos teus dados, ou opor-te ao tratamento, por e-mail para {CONFIG.emailSuporte}. Também podes apresentar reclamação à CNPD (cnpd.pt).</p>
        <p style={{ opacity: 0.8 }}>Produto digital, comemorativo e independente, sem qualquer ligação oficial ao Sport Lisboa e Benfica.</p>
      </div>
      <p style={{ marginTop: 20 }}><a className="link" href="/">← Voltar</a></p>
    </main>
  )
}
