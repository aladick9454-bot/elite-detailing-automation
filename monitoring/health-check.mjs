
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const env = process.env;

const interval = Math.max(
  10000,
  Number(env.CHECK_INTERVAL_MS) || 60000
);

const state = new Map();

async function notify(text) {
  const url =
    `https://api.telegram.org/bot${env.MANAGER_BOT_TOKEN}/sendMessage`;

  const response = await fetch(url, {
    method: 'POST',

    headers: {
      'Content-Type': 'application/json'
    },

    body: JSON.stringify({
      chat_id: env.MANAGER_CHAT_ID,
      text
    }),

    signal: AbortSignal.timeout(15000)
  });

  const result = await response.json();

  if (!response.ok || !result.ok) {
    throw new Error('Telegram notification failed');
  }
}

async function checkHttp(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return response;
}

const services = [
  {
    name: 'n8n',

    check: async () => {
      await checkHttp(env.N8N_HEALTH_URL);
    }
  },

  {
    name: 'PostgreSQL',

    check: async () => {
      const result = await exec('docker', [
        'exec',
        env.POSTGRES_CONTAINER,
        'psql',
        '-U', env.POSTGRES_USER,
        '-d', env.POSTGRES_DB,
        '-tAc', 'SELECT 1'
      ], {
        timeout: 15000
      });

      if (result.stdout.trim() !== '1') {
        throw new Error('Database check failed');
      }
    }
  },

  {
    name: 'Analytics API',

    check: async () => {
      const response = await checkHttp(
        env.ANALYTICS_URL,
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
            'X-Analytics-Key':
              env.ANALYTICS_API_KEY
          },

          body: JSON.stringify({
            period: 'today'
          })
        }
      );

      const data = await response.json();

      if (
        !data.analytics ||
        typeof data.report !== 'string'
      ) {
        throw new Error('Invalid analytics response');
      }
    }
  },

  {
    name: 'Analytics Dashboard',

    check: async () => {
      await checkHttp(env.DASHBOARD_URL);
    }
  }
];

async function checkService(service) {
  const previous = state.get(service.name) ?? {
    failures: 0,
    alerted: false
  };

  try {
    await service.check();

    console.log(
      `[OK] ${service.name}`
    );

    previous.failures = 0;

    if (previous.alerted) {
      await notify(
        `✅ Сервис восстановлен: ${service.name}`
      );

      previous.alerted = false;
    }

  } catch (error) {
    previous.failures++;

    console.error(
      `[FAIL] ${service.name}: ${error.message}`
    );

    if (
      previous.failures >= 2 &&
      !previous.alerted
    ) {
      try {
        await notify(
          `🚨 ELITE DETAILING\n\n` +
          `Сервис недоступен: ${service.name}\n` +
          `Неудачных проверок: ${previous.failures}\n` +
          `Проверьте состояние системы.`
        );

        previous.alerted = true;

      } catch {
        console.error('Alert delivery failed');
      }
    }
  }

  state.set(service.name, previous);
}

console.log('ELITE Monitoring started');

while (true) {
  console.log(
    '\n' + new Date().toISOString()
  );

  await Promise.allSettled(
    services.map(checkService)
  );

  await new Promise(resolve =>
    setTimeout(resolve, interval)
  );
}
