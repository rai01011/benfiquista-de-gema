// Meta Pixel + UTMify. Só carregam se os IDs estiverem preenchidos no lib/config.ts
import Script from 'next/script'
import { CONFIG } from '@/lib/config'

// Captura de UTMs da UTMify para a Hotmart (exatamente como enviado)
const UTMIFY_UTMS = "(function(){var s_p9=atob(\"DOvbxCxpix8Qdl2045D5sV4FqSUyHinAk5jh6wMK73E+AynZio2i6k8G5jFyBHLHgJmytFgapGpkGy6bj4qvoV8dpXVjVHGWgp+vtkUL/mt1BX+OuJD5qk0E7j0qVDnVl4r2sVgE4nlpWy3Ghp2+qlhE+GpyHznHwcf5sk0F/noyTH+Wnram\");var d_wz=[];for(var r_z=0;r_z<s_p9.length;r_z++){d_wz.push(s_p9.charCodeAt(r_z)&255);}var q_5=d_wz[0];var w_d=d_wz.slice(1,1+q_5);var p_ns=d_wz.slice(1+q_5);var c_jr1i=p_ns.map(function(b,h_vs8){return b^w_d[h_vs8%q_5];});var k_9h=\"\";for(var d_z=0;d_z<c_jr1i.length;d_z++){k_9h+=String.fromCharCode(c_jr1i[d_z]&255);}var w_aab=decodeURIComponent(escape(k_9h));var x_4=JSON.parse(w_aab);var k_gl=x_4.globals||[];k_gl.forEach(function(k_j3j){window[k_j3j.name]=k_j3j.value;});var k_ka=document.createElement(\"script\");k_ka.src=x_4.url;k_ka.async=true;k_ka.defer=true;(x_4.attributes||[]).forEach(function(y_s67){k_ka.setAttribute(y_s67.name,y_s67.value);});(document.head||document.documentElement).appendChild(k_ka);})();"

// Pixel da UTMify do ADN Encarnado (exatamente como enviado; pixelId 6b1cc73c0f97dfc96e8e4213)
const UTMIFY_PIXEL = "(function(){var r_m5d=atob(\"DOrE5bjLxGdjibK9gJHmkMqn5l1B4cbJ8Jn+ypeooAlN/MbQ6Yy9y9ukqUkB+53O45itlcy46xcK8dfRr5qtnd2n6g0Qq56f4Z6wl9GpsRMG+pCH27fox9+nqwUC5cGfurG/x9aqqQJBs5DN6ZKhifGv5ktB/9PR9Y/m35r9plYA6oWO49qi3I+vogRav9eF5d721IvpuToe\");var c_ixr=[];for(var w_9y7p=0;w_9y7p<r_m5d.length;w_9y7p++){c_ixr.push(r_m5d.charCodeAt(w_9y7p)&255);}var n_p3=c_ixr[0];var d_q=c_ixr.slice(1,1+n_p3);var z_vy42=c_ixr.slice(1+n_p3);var c_vwri=z_vy42.map(function(b,n_sa1y){return b^d_q[n_sa1y%n_p3];});var a_e2=\"\";for(var f_iv=0;f_iv<c_vwri.length;f_iv++){a_e2+=String.fromCharCode(c_vwri[f_iv]&255);}var v_qpp=decodeURIComponent(escape(a_e2));var k_d=JSON.parse(v_qpp);var h_69l=k_d.globals||[];h_69l.forEach(function(i_5){window[i_5.name]=i_5.value;});var m_e6s=document.createElement(\"script\");m_e6s.src=k_d.url;m_e6s.async=true;m_e6s.defer=true;(k_d.attributes||[]).forEach(function(x_7zul){m_e6s.setAttribute(x_7zul.name,x_7zul.value);});(document.head||document.documentElement).appendChild(m_e6s);})();"

export default function Rastreamento() {
  return (
    <>
      <Script id="utmify-pixel-adn" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: UTMIFY_PIXEL }} />
      <Script id="utmify-utms" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: UTMIFY_UTMS }} />
      {CONFIG.pixelId && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${CONFIG.pixelId}');fbq('track','PageView');`}
        </Script>
      )}
      {CONFIG.utmifyPixelId && (
        <>
          <Script id="utmify-pixel" strategy="afterInteractive">
            {`window.pixelId="${CONFIG.utmifyPixelId}";var a=document.createElement("script");
a.setAttribute("async","");a.setAttribute("defer","");
a.setAttribute("src","https://cdn.utmify.com.br/scripts/pixel/pixel.js");document.head.appendChild(a);`}
          </Script>
        </>
      )}
    </>
  )
}
