import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  applyDropboxCors,
  clearOAuthStateCookie,
  escapeHtml,
  exchangeCodeForDropboxTokens,
  getDropboxEnv,
  getOAuthStateCookie,
  getRequestSearchParams,
  sendHtml,
  sendJson,
  timingSafeEqualStrings,
  verifySignedOAuthState,
} from '../_lib/dropbox.js';

function renderResultPage(options: {
  title: string;
  heading: string;
  message: string;
  isError?: boolean;
  refreshTokenForBootstrap?: string | null;
  alreadyConfigured?: boolean;
}): string {
  const accentColor = options.isError ? '#DC2626' : '#FFD600';
  const badgeText = options.isError ? 'AUTORIZAÇÃO RECUSADA' : 'NIL-SON MUSIC · DROPBOX OAUTH 2.0';
  const safeToken = options.refreshTokenForBootstrap ? escapeHtml(options.refreshTokenForBootstrap) : '';

  const tokenBlock = safeToken
    ? `
      <div class="box">
        <p class="label">DROPBOX_REFRESH_TOKEN (apenas para configuração inicial na Vercel)</p>
        <textarea id="rt" readonly rows="3" spellcheck="false">${safeToken}</textarea>
        <div class="actions">
          <button type="button" id="copyBtn">Copiar Refresh Token</button>
          <span id="copyStatus" class="hint"></span>
        </div>
        <ol class="steps">
          <li>Aceda ao painel da <strong>Vercel &rarr; Project Settings &rarr; Environment Variables</strong>.</li>
          <li>Crie ou atualize a variável privada <code>DROPBOX_REFRESH_TOKEN</code> com o valor acima (sem prefixo <code>VITE_</code>).</li>
          <li>Faça um novo <strong>Redeploy</strong> na Vercel para ativar a variável e feche este separador.</li>
        </ol>
      </div>
      <script>
        (function () {
          var btn = document.getElementById('copyBtn');
          var el = document.getElementById('rt');
          var status = document.getElementById('copyStatus');
          if (btn && el) {
            btn.addEventListener('click', function () {
              el.select();
              el.setSelectionRange(0, el.value.length);
              if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(el.value).then(function () {
                  if (status) status.textContent = 'Token copiado.';
                }).catch(function () {
                  document.execCommand('copy');
                  if (status) status.textContent = 'Token copiado.';
                });
              } else {
                document.execCommand('copy');
                if (status) status.textContent = 'Token copiado.';
              }
            });
          }
          if (window.opener) {
            window.opener.postMessage({ type: 'NILSON_DROPBOX_OAUTH_CALLBACK', ok: true, configured: false }, window.location.origin);
          }
        })();
      </script>
    `
    : `
      <script>
        (function () {
          if (window.opener) {
            window.opener.postMessage({
              type: 'NILSON_DROPBOX_OAUTH_CALLBACK',
              ok: ${options.isError ? 'false' : 'true'},
              configured: ${options.alreadyConfigured ? 'true' : 'false'}
            }, window.location.origin);
          }
        })();
      </script>
    `;

  return `<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(options.title)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: #101010;
      color: #f5f5f5;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .card {
      width: 100%;
      max-width: 620px;
      background: #181818;
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 16px;
      padding: 28px;
      box-shadow: 0 24px 60px rgba(0,0,0,0.45);
    }
    .badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      padding: 6px 10px;
      border-radius: 8px;
      background: ${accentColor};
      color: ${options.isError ? '#ffffff' : '#101010'};
      margin-bottom: 16px;
    }
    h1 { margin: 0 0 10px; font-size: 22px; line-height: 1.3; }
    p { margin: 0 0 16px; color: #c4c4c4; line-height: 1.55; font-size: 14px; }
    .box {
      margin-top: 18px;
      background: #111111;
      border: 1px solid rgba(255, 214, 0, 0.28);
      border-radius: 12px;
      padding: 16px;
    }
    .label { font-size: 12px; font-weight: 600; color: #FFD600; margin-bottom: 8px; }
    textarea {
      width: 100%;
      background: #0a0a0a;
      color: #ffffff;
      border: 1px solid rgba(255,255,255,0.16);
      border-radius: 8px;
      padding: 10px 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      resize: none;
    }
    .actions {
      margin-top: 10px;
      display: flex;
      align-items: center;
      gap: 12px;
    }
    button {
      background: #FFD600;
      color: #101010;
      border: 0;
      border-radius: 8px;
      padding: 9px 14px;
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
    }
    .hint { font-size: 12px; color: #86efac; }
    .steps { margin: 14px 0 0; padding-left: 18px; color: #d4d4d4; font-size: 13px; line-height: 1.6; }
    code { background: rgba(255,255,255,0.08); padding: 2px 5px; border-radius: 4px; }
  </style>
</head>
<body>
  <main class="card">
    <div class="badge">${escapeHtml(badgeText)}</div>
    <h1>${escapeHtml(options.heading)}</h1>
    <p>${escapeHtml(options.message)}</p>
    ${tokenBlock}
  </main>
</body>
</html>`;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (applyDropboxCors(req, res)) return;

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    sendJson(res, 405, { ok: false, error: 'Método não permitido.' });
    return;
  }

  const params = getRequestSearchParams(req);
  const oauthError = (params.get('error') || '').trim();
  const oauthErrorDescription = (params.get('error_description') || '').trim();
  const code = (params.get('code') || '').trim();
  const state = (params.get('state') || '').trim();
  const cookieState = getOAuthStateCookie(req);

  clearOAuthStateCookie(req, res);

  if (oauthError) {
    const detail = oauthErrorDescription || oauthError;
    sendHtml(
      res,
      400,
      renderResultPage({
        title: 'Erro na Autorização Dropbox · NIL-SON MUSIC',
        heading: 'Autorização Dropbox cancelada ou recusada',
        message: `A Dropbox devolveu o erro: ${detail}. Nenhuma alteração foi aplicada.`,
        isError: true,
      })
    );
    return;
  }

  if (!code || !state) {
    sendHtml(
      res,
      400,
      renderResultPage({
        title: 'Parâmetros em falta · NIL-SON MUSIC',
        heading: 'Pedido de callback inválido',
        message: 'Os parâmetros code e state são obrigatórios para concluir a ligação OAuth 2.0.',
        isError: true,
      })
    );
    return;
  }

  const verifiedState = verifySignedOAuthState(state);
  if (!verifiedState || !cookieState || !timingSafeEqualStrings(cookieState, state)) {
    sendHtml(
      res,
      403,
      renderResultPage({
        title: 'Validação CSRF falhou · NIL-SON MUSIC',
        heading: 'Sessão OAuth inválida ou expirada',
        message:
          'A validação de segurança (state/CSRF) falhou ou expirou. Inicie novamente o processo a partir de uma sessão administrativa autenticada no mesmo navegador.',
        isError: true,
      })
    );
    return;
  }

  try {
    const tokens = await exchangeCodeForDropboxTokens(code);
    const existingRefreshToken = getDropboxEnv().refreshToken;

    if (existingRefreshToken) {
      sendHtml(
        res,
        200,
        renderResultPage({
          title: 'Dropbox Autorizado · NIL-SON MUSIC',
          heading: 'Autorização Dropbox concluída com sucesso',
          message:
            'A variável DROPBOX_REFRESH_TOKEN já se encontra configurada no servidor. Por segurança, nenhum token foi exibido nesta resposta.',
          alreadyConfigured: true,
        })
      );
      return;
    }

    if (!tokens.refreshToken) {
      sendHtml(
        res,
        400,
        renderResultPage({
          title: 'Refresh Token não recebido · NIL-SON MUSIC',
          heading: 'A Dropbox não emitiu um Refresh Token',
          message:
            'Confirme que o pedido foi iniciado via /api/dropbox/auth (com token_access_type=offline) e tente autorizar novamente.',
          isError: true,
        })
      );
      return;
    }

    sendHtml(
      res,
      200,
      renderResultPage({
        title: 'Configurar Refresh Token · NIL-SON MUSIC',
        heading: 'Autorização Dropbox concluída — passo final na Vercel',
        message:
          'O servidor obteve o refresh token da sua conta Dropbox Personal (App Folder). Guarde-o exclusivamente nas variáveis privadas da Vercel.',
        refreshTokenForBootstrap: tokens.refreshToken,
        alreadyConfigured: false,
      })
    );
  } catch (err: unknown) {
    sendHtml(
      res,
      502,
      renderResultPage({
        title: 'Erro na troca de tokens · NIL-SON MUSIC',
        heading: 'Não foi possível concluir a troca OAuth 2.0',
        message: err instanceof Error ? err.message : 'Erro interno ao comunicar com a Dropbox.',
        isError: true,
      })
    );
  }
}
