
const stages = {
  new: 'Новые',
  consultation: 'Консультация',
  interested: 'Заинтересованы',
  booked: 'Записаны',
  in_progress: 'В работе',
  completed: 'Выполнены',
  paid: 'Оплачены',
  lost: 'Закрыты'
};

let leads = [];

const board = document.querySelector('#board');
const search = document.querySelector('#search');
const filter = document.querySelector('#filter');
const status = document.querySelector('#status');

const money = value =>
  Number(value || 0).toLocaleString('ru-RU') + ' ₽';

function element(tag, text, className) {
  const node = document.createElement(tag);

  if (text !== undefined) {
    node.textContent = text;
  }

  if (className) {
    node.className = className;
  }

  return node;
}

function updateStats() {
  document.querySelector('#total').textContent =
    leads.length;

  document.querySelector('#booked').textContent =
    leads.filter(l => l.status === 'booked').length;

  document.querySelector('#manager').textContent =
    leads.filter(l => l.needs_manager).length;

  const active = leads.filter(l =>
    ['interested', 'booked', 'in_progress', 'completed']
      .includes(l.status)
  );

  const revenue = active.reduce(
    (sum, l) => sum + Number(l.estimated_price || 0),
    0
  );

  document.querySelector('#revenue').textContent =
    money(revenue);
}

function render() {
  const query = search.value.toLowerCase().trim();

  const filtered = leads.filter(lead => {
    const text = [
      lead.full_name,
      lead.car,
      lead.service,
      lead.lead_id
    ].join(' ').toLowerCase();

    return text.includes(query) &&
      (
        filter.value === 'all' ||
        lead.status === filter.value
      );
  });

  board.replaceChildren();

  for (const [key, title] of Object.entries(stages)) {
    if (
      filter.value !== 'all' &&
      filter.value !== key
    ) continue;

    const items = filtered.filter(l => l.status === key);

    const column = element('section', undefined, 'column');

    column.append(
      element('h3', `${title} · ${items.length}`)
    );

    for (const lead of items) {
      const card = element('article', undefined, 'lead');

      card.append(
        element('p', `Заявка #${lead.lead_id}`),

        element('h3', lead.full_name || 'Новый клиент'),

        element('p', lead.car || 'Автомобиль не указан'),

        element('p', lead.service || 'Услуга не выбрана'),

        element('strong', money(lead.estimated_price))
      );

      if (lead.needs_manager) {
        card.append(
          element('p', 'Требуется менеджер', 'warning'),

          element('p', lead.manager_reason || '')
        );
      }

      column.append(card);
    }

    board.append(column);
  }
}

async function load() {
  status.textContent = 'Загрузка данных...';

  try {
    const response = await fetch('/api/leads');

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    if (!Array.isArray(data.leads)) {
      throw new Error('Invalid API response');
    }

    leads = data.leads;

    updateStats();
    render();

    status.textContent =
      'Обновлено: ' + new Date().toLocaleTimeString('ru-RU');

  } catch (error) {
    status.textContent =
      'Не удалось загрузить CRM: ' + error.message;
  }
}

search.addEventListener('input', render);
filter.addEventListener('change', render);

document.querySelector('#refresh')
  .addEventListener('click', load);

load();

setInterval(load, 30000);
