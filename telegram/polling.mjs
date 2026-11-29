
import fs from 'node:fs/promises';

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const WEBHOOK = process.env.N8N_WEBHOOK_URL;
const SECRET = process.env.N8N_WEBHOOK_SECRET;

if (!TOKEN || !WEBHOOK || !SECRET) {
  throw new Error('Missing environment variables');
}

const API = `https://api.telegram.org/bot${TOKEN}`;

const OFFSET_FILE = new URL(
  './offset.json',
  import.meta.url
);

let offset = 0;
let running = true;

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

async function telegram(method, body = {}) {
  const response = await fetch(`${API}/${method}`, {
    method: 'POST',

    headers: {
      'Content-Type': 'application/json'
    },

    body: JSON.stringify(body),

    signal: AbortSignal.timeout(45000)
  });

  const data = await response.json();

  if (!response.ok || !data.ok) {
    throw new Error(
      `Telegram ${method}: ${data.description || response.status}`
    );
  }

  return data.result;
}

async function loadOffset() {
  try {
    const data = JSON.parse(
      await fs.readFile(OFFSET_FILE, 'utf8')
    );

    offset = Number.isSafeInteger(data.offset)
      ? data.offset
      : 0;

  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
}

async function saveOffset(value) {
  await fs.writeFile(
    OFFSET_FILE,
    JSON.stringify({ offset: value })
  );

  offset = value;
}

async function forwardToN8n(update) {
  const response = await fetch(WEBHOOK, {
    method: 'POST',

    headers: {
      'Content-Type': 'application/json',
      'X-Webhook-Secret': SECRET
    },

    body: JSON.stringify(update),

    signal: AbortSignal.timeout(120000)
  });

  if (!response.ok) {
    throw new Error(`n8n HTTP ${response.status}`);
  }
}

async function start() {
  await loadOffset();

  const bot = await telegram('getMe');

  console.log(`Bot connected: @${bot.username}`);

  await telegram('deleteWebhook', {
    drop_pending_updates: false
  });

  console.log('Webhook disabled');
  console.log('Long Polling started');

  while (running) {
    try {
      const updates = await telegram('getUpdates', {
        offset,
        timeout: 30,
        limit: 20,
        allowed_updates: ['message']
      });

      for (const update of updates) {
        if (!running) break;

        const message = update.message;

        if (
          message?.chat?.type === 'private' &&
          typeof message.text === 'string'
        ) {
          await forwardToN8n(update);

          console.log(
            `Update ${update.update_id} processed`
          );
        }

        await saveOffset(update.update_id + 1);
      }

    } catch (error) {
      // Не выводим URL с токеном в консоль
      const safeMessage = String(error.message)
        .replaceAll(TOKEN, '[REDACTED]');

      console.error('Polling error:', safeMessage);

      await sleep(5000);
    }
  }
}

process.on('SIGINT', () => {
  running = false;
  console.log('Stopping Long Polling...');
});

start().catch(error => {
  console.error(
    String(error.message)
      .replaceAll(TOKEN, '[REDACTED]')
  );

  process.exitCode = 1;
});
