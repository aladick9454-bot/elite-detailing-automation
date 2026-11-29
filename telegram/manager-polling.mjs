
const token = process.env.MANAGER_BOT_TOKEN;
const managerId = process.env.MANAGER_CHAT_ID;

const webhook =
  process.env.ANALYTICS_WEBHOOK_URL;

const apiKey =
  process.env.ANALYTICS_API_KEY;

if (!token || !managerId || !webhook || !apiKey) {
  throw new Error('Missing manager configuration');
}

const base = `https://api.telegram.org/bot${token}`;

async function telegram(method, body) {
  const response = await fetch(`${base}/${method}`, {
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
      `Telegram HTTP ${response.status}`
    );
  }

  return data.result;
}

async function send(chatId, text) {
  const chars = Array.from(String(text));

  for (let i = 0; i < chars.length; i += 1900) {
    await telegram('sendMessage', {
      chat_id: chatId,
      text: chars.slice(i, i + 1900).join('')
    });
  }
}

const commands = {
  '/today': 'today',
  '/yesterday': 'yesterday',
  '/week': 'week',
  '/month': 'month'
};

const help = [
  'ELITE DETAILING — Manager',
  '',
  '/today — сегодня',
  '/yesterday — вчера',
  '/week — текущая неделя',
  '/month — текущий месяц'
].join('\n');

async function handle(message) {
  const chatId = String(message.chat?.id ?? '');
  const userId = String(message.from?.id ?? '');

  if (
    message.chat?.type !== 'private' ||
    chatId !== managerId ||
    userId !== managerId
  ) {
    return;
  }

  const command = String(message.text ?? '')
    .trim()
    .split(/\s+/)[0]
    .split('@')[0]
    .toLowerCase();

  if (!Object.hasOwn(commands, command)) {
    await send(chatId, help);
    return;
  }

  try {
    const response = await fetch(webhook, {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
        'X-Analytics-Key': apiKey
      },

      body: JSON.stringify({
        period: commands[command]
      }),

      signal: AbortSignal.timeout(20000)
    });

    if (!response.ok) {
      throw new Error(
        `Analytics HTTP ${response.status}`
      );
    }

    const result = await response.json();

    if (typeof result.report !== 'string') {
      throw new Error('Invalid report');
    }

    await send(chatId, result.report);

  } catch (error) {
    console.error('Report request failed');

    await send(
      chatId,
      'Не удалось получить отчёт. Попробуйте позже.'
    );
  }
}

await telegram('deleteWebhook', {
  drop_pending_updates: false
});

console.log('Manager Bot connected');
console.log('Long Polling started');

let offset = 0;

while (true) {
  try {
    const updates = await telegram('getUpdates', {
      offset,
      timeout: 30,
      allowed_updates: ['message']
    });

    for (const update of updates) {
      offset = update.update_id + 1;

      if (update.message) {
        await handle(update.message);
      }
    }

  } catch (error) {
    console.error('Manager polling error');

    await new Promise(resolve =>
      setTimeout(resolve, 5000)
    );
  }
}
