export const elements = {
  separator: { tag: 'V-201', name: 'Separador', location: 'Convés A · Módulo de separação', description: 'Recebe o fluido pela linha de entrada. A PT simulada situa o ponto de trabalho junto ao equipamento.', status: '● Em operação' },
  sdv: { tag: 'SDV-101', name: 'Válvula de bloqueio de emergência', location: 'Convés A · Linha de entrada', description: 'Interrompe a alimentação do trecho quando atua. A posição indicada é um registro distinto do comando de fechamento.', status: 'Comando de fechamento: não emitido · Posição indicada: aberta' },
  detector: { tag: 'GD-301', name: 'Detector de gás', location: 'Convés A · Zona Z-A', description: 'Integra a detecção de gás do sistema F&G (fogo e gás) da zona do trabalho.', status: '● Disponível' },
  work: { tag: 'PT-071', name: 'Ponto de trabalho a quente', location: 'Convés A · Zona Z-A', description: 'A marca no convés indica a área de trabalho junto ao separador V-201. Consulte a permissão e os registros de F&G.', status: '◇ Intervenção simulada' },
} as const;

export type ElementId = keyof typeof elements;
export type Variant = 'same' | 'other';

export function records(variant: Variant) {
  const same = variant === 'same';
  return [
    { id: 'permit', source: 'Permissão de Trabalho · PT-071', time: '08:00', text: 'Trabalho a quente no Convés A, zona Z-A, junto ao V-201. Nesta lição, cabe ao técnico recomendar o avanço simulado se o conjunto de evidências confirmar a cobertura da zona, ou encaminhar a indisponibilidade nessa zona à autoridade de área.' },
    { id: 'matrix', source: 'Matriz de causa e efeito · F&G', time: '08:05', text: 'Nesta cena, GD-301 aciona a entrada de detecção de gás da zona Z-A. GD-302 pertence à zona Z-B. As entradas representam zonas distintas.' },
    { id: 'inhibition', source: 'Registro de inibição · F&G', time: '08:10', text: same ? 'GD-301 (Z-A) inibido. O registro indica perda da função de detecção representada para a zona da PT.' : 'GD-302 (Z-B) inibido. GD-301 (Z-A) disponível. O registro confirma a função de detecção representada para a zona da PT.' },
  ];
}

export function evaluate(variant: Variant, response: FormData) {
  const same = variant === 'same';
  const condition = response.get('condition') === variant;
  const disposition = response.get('disposition') === (same ? 'escalate' : 'advance');
  const evidence = response.get('citation') === 'inhibition';
  return {
    condition, disposition, evidence,
    explanation: same
      ? 'GD-301 está inibido na zona Z-A, onde ocorre o trabalho. Encaminhe à autoridade de área a indisponibilidade, a tag, a zona e o registro correspondente.'
      : 'A inibição está registrada para GD-302 na zona Z-B. O mesmo registro confirma GD-301 disponível na zona Z-A. Pelo roteiro desta PT simulada, a evidência sustenta recomendar avanço.',
  };
}
