import 'dotenv/config';

function getPublicAppUrl(): string {
  const configuredUrl = process.env.TELEGRAM_APP_URL?.trim();
  const vercelUrl = process.env.VERCEL_URL?.trim();
  const value = configuredUrl || (vercelUrl ? `https://${vercelUrl}` : '');
  if (!value) {
    throw new Error('Set TELEGRAM_APP_URL to the deployed HTTPS application URL.');
  }
  const url = new URL(value);
  if (url.protocol !== 'https:') {
    throw new Error('TELEGRAM_APP_URL must use HTTPS.');
  }
  return url.origin;
}

async function callTelegram(method: string, token: string, body: unknown) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  const result = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    description?: string;
  };
  if (!response.ok || !result.ok) {
    throw new Error(
      `${method} failed${result.description ? `: ${result.description}` : ` (HTTP ${response.status})`}`
    );
  }
}

async function main() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (!token || !webhookSecret) {
    throw new Error('Set TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET first.');
  }
  if (!/^[A-Za-z0-9_-]{1,256}$/.test(webhookSecret)) {
    throw new Error('TELEGRAM_WEBHOOK_SECRET contains unsupported characters.');
  }

  const webhookUrl = `${getPublicAppUrl()}/api/telegram/webhook`;
  await callTelegram('setWebhook', token, {
    url: webhookUrl,
    secret_token: webhookSecret,
    allowed_updates: ['message'],
  });
  await callTelegram('setMyCommands', token, {
    commands: [
      { command: 'start', description: 'Démarrer Touchdown' },
      { command: 'vol', description: 'Rechercher un vol' },
      { command: 'heure', description: 'Calculer l’heure conseillée' },
      { command: 'suivre', description: 'Activer un rappel automatique' },
      { command: 'mesvols', description: 'Voir les vols suivis' },
      { command: 'arreter', description: 'Arrêter le suivi d’un vol' },
      { command: 'trajet', description: 'Régler trajet et marge' },
    ],
  });
  console.log(`Telegram webhook configured for ${webhookUrl}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Telegram webhook setup failed.');
  process.exitCode = 1;
});
