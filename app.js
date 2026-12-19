const $ = selector => document.querySelector(selector);
const roleIcon = id => './assets/role' + id + '.webp';
const balanced = $('#balanced');
let team = [29, 12, 28, 8, 17];
let map = maps[0];
let timer;

function notify(message) {
  clearTimeout(timer);
  $('#toast').textContent = message;
  timer = setTimeout(() => $('#toast').textContent = '', 3000);
}

function draw(previous, fixed, allRoles) {
  const locked = previous.filter((_, i) => fixed[i]);
  const available = agents.map((_, i) => i).filter(id => !locked.includes(id));
  const countRoles = ids => new Set(ids.map(id => agents[id][1])).size;
  if (allRoles && countRoles(locked) + previous.length - locked.length < roles.length) return null;
  // Reject incomplete teams to keep every valid ordered combination equally likely.
  let result;
  do {
    const pool = available.slice();
    result = previous.map((id, i) => fixed[i] ? id :
      pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  } while (allRoles && countRoles(result) < roles.length);
  return result;
}

const cards = team.map((_, index) => {
  const card = $('#card').content.firstElementChild.cloneNode(true);
  card.querySelector('b').textContent = '0' + (index + 1);
  const input = card.querySelector('input');
  input.placeholder = 'プレイヤー ' + (index + 1);
  input.setAttribute('aria-label', input.placeholder + ' の名前（任意）');
  const lock = card.querySelector('button');
  lock.onclick = () => {
    lock.setAttribute('aria-pressed', lock.getAttribute('aria-pressed') !== 'true');
    lock.title = lock.matches('[aria-pressed=true]') ? '固定を解除' : 'エージェントを固定';
  };
  lock.title = 'エージェントを固定';
  $('#cards').append(card);
  return card;
});

function renderCard(i) {
  const card = cards[i];
  const [name, role, color] = agents[team[i]];
  card.style.setProperty('--accent', color);
  card.querySelector('.portrait').src = './assets/' + team[i] + '.webp';
  card.querySelector('h2').textContent = name;
  card.querySelector('.role img').src = roleIcon(role);
  card.querySelector('.role span').textContent = roles[role];
  card.querySelector('button').setAttribute('aria-label', name + 'を固定');
}

function renderMap() {
  $('#landscape').src = './assets/map' + map[0] + '.webp';
  $('#mapName').textContent = map[1];
}

function reveal(element, delay = 0) {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    element.animate([{opacity: .25, transform: 'translateY(6px)'}, {opacity: 1, transform:'none'}],
      {duration: 320, delay, fill: 'backwards'});
  }
}

$('#roll').onclick = () => {
  const fixed = cards.map(card => !!card.querySelector('[aria-pressed=true]'));
  if (fixed.every(Boolean)) return notify('抽選するカードの固定を解除してください');
  const next = draw(team, fixed, balanced.checked);
  if (!next) return notify('全ロールを含めるには、重複したロールの固定を解除してください');
  team = next;
  cards.forEach((card, i) => {
    if (fixed[i]) return;
    renderCard(i);
    reveal(card.querySelector('.visual'), i * 45);
  });
};

$('#rerollMap').onclick = () => {
  const options = maps.filter(item => item !== map);
  map = options[Math.floor(Math.random() * options.length)];
  renderMap();
  reveal($('#landscape'));
  reveal($('#mapName'));
};

$('#share').onclick = async () => {
  const lines = cards.map((card, i) => {
    const player = card.querySelector('input').value.trim();
    return (player ? player + '：' : '') + agents[team[i]][0];
  });
  lines.push('マップ：' + map[1]);
  const result = lines.join('\n');
  try {
    await navigator.clipboard.writeText(result);
  } catch {
    const field = document.createElement('textarea');
    field.value = result;
    document.body.append(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    if (!copied) return window.prompt('結果を選択してコピーしてください', result);
  }
  notify('結果をコピーしました');
};

$('#guide').onclick = () => $('dialog').showModal();
for (const id of [2, 0, 1, 3]) {
  const icon = new Image();
  icon.src = roleIcon(id);
  icon.title = roles[id];
  icon.alt = '';
  $('#icons').append(icon);
}
team.forEach((_, i) => renderCard(i));
renderMap();
