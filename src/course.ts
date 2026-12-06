import './style.css';

const valves = document.querySelector<HTMLElement>('#valvulas')!;
const cases = document.querySelector<HTMLElement>('#estudos-de-caso')!;
const navigation = document.querySelectorAll<HTMLAnchorElement>('.course-nav a');
let caseLoaded = false;

async function showView(focusTitle: boolean) {
  const showCase = location.hash === '#estudos-de-caso';
  valves.hidden = showCase;
  cases.hidden = !showCase;
  const section = showCase ? cases : valves;
  for (const link of navigation) {
    if (link.dataset.view === section.id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (focusTitle) section.querySelector('h1')?.focus();
  if (showCase && !caseLoaded) {
    caseLoaded = true;
    try {
      await import('./main');
    } catch (error) {
      caseLoaded = false;
      console.error(error);
      if (!cases.querySelector('[role="alert"]')) {
        const alert = document.createElement('p');
        alert.setAttribute('role', 'alert');
        alert.textContent = 'O caso não carregou. Atualize a página para tentar novamente.';
        cases.prepend(alert);
      }
    }
  }
}

window.addEventListener('hashchange', () => void showView(true));
void showView(false);

const parts = {
  body: ['Corpo', 'Contém o fluido e conecta a válvula à tubulação.'],
  ball: ['Esfera (obturador)', 'Gira para alinhar a passagem interna com a linha ou interromper a passagem.'],
  seat: ['Sedes', 'Fazem contato com a esfera para vedar a passagem interna na posição fechada.'],
  stem: ['Haste', 'Transmite o movimento do acionamento para a esfera.'],
  seal: ['Vedação da haste', 'Limita o vazamento para o exterior na região onde a haste atravessa o corpo.'],
  actuator: ['Atuador', 'Produz o movimento da haste em uma válvula automatizada. Em uma válvula manual, pode haver uma alavanca ou outro mecanismo de acionamento.'],
};

const partList = document.querySelector('#valve-parts')!;
const model = document.querySelector('#valve-model')!;
const description = document.querySelector('#part-description')!;

function selectPart(id: keyof typeof parts) {
  const [name, explanation] = parts[id];
  const title = document.createElement('strong');
  title.textContent = name;
  const text = document.createElement('p');
  text.textContent = explanation;
  description.replaceChildren(title, text);
  for (const button of partList.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.value === id));
  }
  for (const marker of model.querySelectorAll('[data-part]')) {
    marker.classList.toggle('selected', marker.getAttribute('data-part') === id);
  }
}

for (const id of Object.keys(parts) as (keyof typeof parts)[]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'secondary';
  button.value = id;
  button.textContent = parts[id][0];
  button.addEventListener('click', () => selectPart(id));
  partList.append(button);
}
selectPart('body');

const rotate = document.querySelector<HTMLButtonElement>('#rotate-valve')!;
rotate.addEventListener('click', () => {
  const closed = model.classList.toggle('closed');
  rotate.textContent = closed ? 'Abrir válvula' : 'Fechar válvula';
  document.querySelector('#valve-position')!.textContent = closed
    ? 'Posição ilustrada · fechada'
    : 'Posição ilustrada · aberta';
});

const answer = document.querySelector<HTMLSelectElement>('#valve-answer')!;
const feedback = document.querySelector('#valve-feedback')!;
document.querySelector('#valve-check')!.addEventListener('submit', event => {
  event.preventDefault();
  feedback.textContent = answer.value === 'seat'
    ? 'Correto. A sede faz contato com a esfera e veda a passagem interna.'
    : 'Tente novamente. No corte, procure a peça que fica entre o corpo e a esfera.';
});
answer.addEventListener('change', () => { feedback.textContent = ''; });
