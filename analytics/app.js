
const $ = id => document.getElementById(id);

const money = value =>
  Number(value ?? 0).toLocaleString('ru-RU', {
    maximumFractionDigits: 2
  }) + ' ₽';

function element(tag, className, text) {
  const node = document.createElement(tag);

  if (className) {
    node.className = className;
  }

  if (text !== undefined) {
    node.textContent = text;
  }

  return node;
}

function renderMetrics(a) {
  const metrics = [
    ['Выручка', money(a.revenue)],
    ['Всего заявок', a.total_leads],
    ['Конверсия', `${a.conversion_rate}%`],
    ['Средний чек', money(a.average_check)],
    ['Оплаченные заказы', a.paid_orders],
    ['Новые клиенты', a.new_customers],
    ['Вернувшиеся клиенты', a.returning_customers],
    ['Средняя оценка', a.average_rating ?? '—'],
    ['Бронирования', a.total_bookings],
    ['Отменённые записи', a.cancelled_bookings],
    ['Негативные отзывы', a.negative_reviews],
    ['Отправлено уведомлений', a.notifications_sent]
  ];

  const container = $('metrics');

  container.replaceChildren();

  metrics.forEach(([label, value], i) => {
    const card = element('article', 'metric');

    card.style.animationDelay =
      `${i * 35}ms`;

    card.append(
      element('span', '', label),
      element('strong', '', value)
    );

    container.append(card);
  });
}

function renderBars(id, data, formatter) {
  const container = $(id);

  container.replaceChildren();

  if (!data.length) {
    container.append(
      element('p', '', 'Нет данных за период')
    );

    return;
  }

  const max = Math.max(
    1,
    ...data.map(item => Number(item.value))
  );

  data.forEach(item => {
    const row = element('div', 'chart-row');

    const label = element('div', 'chart-label');

    label.append(
      element('span', '', item.label),
      element('strong', '', formatter(item.value))
    );

    const track = element('div', 'bar-track');
    const bar = element('div', 'bar');

    const width = Math.min(
      100,
      Math.max(0, Number(item.value) / max * 100)
    );

    bar.style.width = `${width}%`;

    track.append(bar);
    row.append(label, track);
    container.append(row);
  });
}

let activeRequest;

async function loadAnalytics() {
  activeRequest?.abort();

  const controller = new AbortController();
  activeRequest = controller;

  const period = $('period').value;

  $('refresh').disabled = true;
  $('status').textContent = 'Загрузка данных...';

  try {
    const response = await fetch(
      `/api/analytics?period=${encodeURIComponent(period)}`,
      {
        signal: controller.signal,
        cache: 'no-store'
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const result = await response.json();

    const a = result.analytics;

    if (!a) {
      throw new Error('Invalid analytics response');
    }

    renderMetrics(a);

    renderBars(
      'revenue-chart',
      (a.daily_revenue ?? []).map(item => ({
        label: item.day,
        value: item.revenue
      })),
      money
    );

    renderBars(
      'services-chart',
      (a.services ?? []).map(item => ({
        label: item.service,
        value: item.total
      })),
      value => String(value)
    );

    $('report').textContent = result.report;

    $('status').textContent =
      'Обновлено: ' +
      new Date().toLocaleTimeString('ru-RU');

  } catch (error) {
    if (error.name === 'AbortError') return;

    $('status').textContent =
      'Ошибка загрузки. Проверьте сервер и n8n.';

    [
      'metrics',
      'revenue-chart',
      'services-chart',
      'report'
    ].forEach(id => $(id).replaceChildren());

  } finally {
    if (activeRequest === controller) {
      $('refresh').disabled = false;
    }
  }
}

$('period').addEventListener(
  'change',
  loadAnalytics
);

$('refresh').addEventListener(
  'click',
  loadAnalytics
);

loadAnalytics();
