import { elements, records, evaluate, type ElementId, type Variant } from './scenario';
import { createScene } from './scene';

function get<T extends HTMLElement>(id: string) {
  return document.getElementById(id) as T;
}

const list = get('elements');
const diagram = document.querySelector<SVGSVGElement>('.diagram svg')!;
const search = get<HTMLInputElement>('search');
const form = get<HTMLFormElement>('decision');
const citation = get<HTMLSelectElement>('citation');
const feedback = get('feedback');
let variant: Variant = 'same';
let opened = new Set<string>();
const scene = createScene(get('scene'), select);

for (const [id, element] of Object.entries(elements)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'secondary';
  button.dataset.element = id;
  button.textContent = element.tag;
  button.title = element.name;
  button.addEventListener('click', () => select(id as ElementId));
  list.append(button);
}

for (const symbol of diagram.querySelectorAll<SVGGElement>('[data-svg]')) {
  const activate = () => select(symbol.dataset.svg as ElementId);
  symbol.addEventListener('click', activate);
  symbol.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activate();
    }
  });
}

function select(id: ElementId) {
  scene.select(id);
  for (const button of list.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.element === id));
  }
  for (const symbol of diagram.querySelectorAll<SVGGElement>('[data-svg]')) {
    symbol.setAttribute('aria-pressed', String(symbol.dataset.svg === id));
  }
  const element = elements[id];
  const status = id === 'detector' && variant === 'same' ? '⚠ Inibido' : element.status;
  get('sheet').innerHTML = `<div class="panel-head"><h2>Ficha do elemento</h2><span class="tag">${element.tag}</span></div>
    <div class="body"><h3>${element.name}</h3><p class="location">${element.location}</p><p>${element.description}</p><p class="status">${status}</p></div>`;
}

search.addEventListener('input', () => {
  const query = search.value.trim().toUpperCase();
  const matches = (Object.keys(elements) as ElementId[]).filter(id => elements[id].tag.includes(query));
  get('search-status').textContent = query && matches.length === 0 ? 'Nenhuma tag encontrada' : '';
  if (query && matches.length === 1) select(matches[0]);
});

function setTrace(active: boolean) {
  diagram.classList.toggle('traced', active);
  get('trace').setAttribute('aria-pressed', String(active));
}

get('trace').addEventListener('click', () => setTrace(!diagram.classList.contains('traced')));
get('deck').addEventListener('click', () => scene.view(true));
get('overview').addEventListener('click', () => scene.view(false));

function renderRecords() {
  const panel = get('evidence');
  panel.replaceChildren();
  citation.replaceChildren(new Option('Selecione', ''));
  for (const record of records(variant)) {
    const details = document.createElement('details');
    details.innerHTML = `<summary>${record.source}<small>${record.time}</small></summary><p>${record.text}</p>`;
    details.addEventListener('toggle', () => {
      if (details.open && !opened.has(record.id)) {
        opened.add(record.id);
        citation.add(new Option(record.source, record.id));
      }
    });
    panel.append(details);
  }
}

function resetCase() {
  opened = new Set();
  form.reset();
  feedback.replaceChildren();
  search.value = '';
  get('search-status').textContent = '';
  renderRecords();
  setTrace(false);
  scene.view(false);
  select('work');
}

function showFeedback(result: ReturnType<typeof evaluate>) {
  const correct = result.condition && result.disposition && result.evidence;
  feedback.innerHTML = `<div class="result"><strong>${correct ? 'Decisão fundamentada' : 'Revise a fundamentação'}</strong>
    <ul><li>Condição observada · ${result.condition ? 'correta' : 'rever'}</li>
    <li>Disposição proposta · ${result.disposition ? 'correta' : 'rever'}</li>
    <li>Evidência citada · ${result.evidence ? 'suficiente para o critério' : 'confira o registro de inibição'}</li></ul>
    <p>${result.explanation}</p><button id="next" type="button" class="secondary">Experimentar outra variante</button></div>`;
  get('next').addEventListener('click', () => {
    variant = variant === 'same' ? 'other' : 'same';
    resetCase();
    get('reset').focus();
  });
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const response = new FormData(form);
  const result = evaluate(variant, response);
  showFeedback(result);
  if (result.condition && result.disposition && result.evidence) {
    form.dispatchEvent(new Event('case-completed', { bubbles: true }));
  }
  select('detector');
});
get('reset').addEventListener('click', resetCase);
resetCase();
