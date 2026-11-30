// Troca de termos: clínica/paciente → empresa/cliente.
// Converte os textos PADRÃO já salvos (tarefas, checklists, jornadas e pautas). O que foi escrito à mão não muda.
// Só mexe em texto; é seguro rodar várias vezes e não marca os dados como alterados.
'use strict';

const OLD_TERMS = {
  "WhatsApp da clínica": "WhatsApp da empresa",
  "Diagnóstico da clínica": "Diagnóstico da empresa",
  "Procedimentos prioritários: análise de rentabilidade e decisão": "Produtos e serviços prioritários: análise de rentabilidade e decisão",
  "Lista da clínica": "Lista da empresa",
  "Decisão da clínica registrada": "Decisão da empresa registrada",
  "Orientações de gravação para a clínica": "Orientações de gravação para a empresa",
  "Procedimentos cadastrados": "Produtos e serviços cadastrados",
  "Recepção treinada, todos os leads registrados com status e follow-up mensal iniciado.": "Equipe treinada, todos os leads registrados com status e follow-up mensal iniciado.",
  "Treinamento comercial da recepção": "Treinamento comercial da equipe",
  "Auditoria de faturamento, leads e origem dos novos pacientes": "Auditoria de faturamento, leads e origem dos novos clientes",
  "Pergunta “como conheceu a clínica”": "Pergunta “como conheceu a empresa”",
  "Ofertas de retorno e manutenção (respeitando indicação clínica)": "Ofertas de retorno e recompra (respeitando a necessidade do cliente)",
  "Verificar regras do conselho, legislação e viabilidade": "Verificar regras do setor, legislação e viabilidade",
  "Materiais, treinamento e controle manual pela clínica": "Materiais, treinamento e controle manual pela empresa",
  "Auditoria do registro de fechamentos pela clínica": "Auditoria do registro de fechamentos pela empresa",
  "Experiência do paciente": "Experiência do cliente",
  "Pós-atendimento, lembrete de retorno e satisfação. Assuntos clínicos sempre com humano.": "Pós-atendimento, lembrete de retorno e satisfação. Assuntos delicados sempre com humano.",
  "Lembrete de retorno": "Lembrete de retorno ou recompra",
  "Fluxo humano para reclamações e assuntos clínicos": "Fluxo humano para reclamações e assuntos delicados",
  "Padrão: pausar tráfego novo e trabalhar a base. Se a clínica quiser manter, registrar aprovação.": "Padrão: pausar tráfego novo e trabalhar a base. Se a empresa quiser manter, registrar aprovação.",
  "Decisão de mídia com a clínica (pausar ou manter) — registrar aprovação": "Decisão de mídia com a empresa (pausar ou manter) — registrar aprovação",
  "Agendamentos": "Oportunidades",
  "Pacientes pagantes": "Clientes pagantes",
  "Roteiros dos criativos e envio à clínica": "Roteiros dos criativos e envio à empresa",
  "Cobrar e receber as gravações da clínica": "Cobrar e receber as gravações da empresa",
  "Aprovar os criativos com a clínica": "Aprovar os criativos com a empresa",
  "Criativo A — dor (atendimento lento, perda de agendamentos)": "Criativo A — dor (atendimento lento, perda de vendas)",
};
const OLD_NOTES = [
  ['1. Resultados do período (investimento, contatos, agendamentos, pacientes)', '1. Resultados do período (investimento, contatos, oportunidades, vendas)'],
  ['5. Pendências da clínica', '5. Pendências da empresa'],
  ['1. Atendimento: tempo de resposta, confirmações e faltas', '1. Atendimento: tempo de resposta, confirmações e desistências'],
  ['1. Situação atual: faturamento, procedimentos, equipe', '1. Situação atual: faturamento, produtos e serviços, equipe'],
  ['2. Como chegam os pacientes e quem responde', '2. Como chegam os clientes e quem responde'],
];
const newTerm = (s) => (Object.hasOwn(OLD_TERMS, s) ? OLD_TERMS[s] : s);
function migrateTerms(st) {
  (st.tasks || []).forEach((t) => {
    if (t.owner === 'Clínica') t.owner = 'Empresa';
    if (!t.custom) { t.title = newTerm(t.title); (t.checklist || []).forEach((i) => { i.t = newTerm(i.t); }); }
    // pauta de reunião já feita é registro: fica como foi escrita
    if (t.meeting && t.status !== 'concluido' && t.notes) OLD_NOTES.forEach(([a, b]) => { t.notes = t.notes.split(a).join(b); });
  });
  (st.clinics || []).forEach((c) => ((c.journey && c.journey.template) || []).forEach((m) => {
    m.title = newTerm(m.title); m.short = newTerm(m.short); m.desc = newTerm(m.desc); m.outputs = (m.outputs || []).map(newTerm);
  }));
  return st;
}

// ---------- segmentos (campo livre com sugestões) ----------
const SEG_KEYS = { estetica: 'Estética', odontologia: 'Odontologia' }; // códigos já salvos
const SEGMENTS = ['Alimentação / restaurante', 'Automotivo', 'Beleza / barbearia', 'Comércio / varejo', 'Construção / reforma', 'Educação / cursos', 'Estética', 'Imobiliário', 'Indústria', 'Moda / vestuário', 'Odontologia', 'Pet', 'Saúde', 'Serviços', 'Tecnologia', 'Academia / esporte', 'Agronegócio', 'Distribuidora'];
const segLabel = (k) => SEG_KEYS[k] || k || '—';
const segKey = (v) => { const s = String(v || '').trim(); const n = noAcc(s); const k = Object.keys(SEG_KEYS).find((x) => x === n); return k || SEGMENTS.find((x) => noAcc(x) === n) || s; };
const segInput = (v) => `<input name="segment" list="segList" value="${v ? esc(segLabel(v)) : ''}" placeholder="Ex.: varejo, serviços" autocomplete="off"><datalist id="segList">${SEGMENTS.map((s) => `<option value="${esc(s)}"></option>`).join('')}</datalist>`;
// segmento pelo CNAE da base (a divisão são os 2 primeiros números; sem CNAE fica em branco)
function segFromCnae(c) {
  const k = { 8630504: 'odontologia', 9602502: 'estetica', 9602501: 'Beleza / barbearia' }[c]; if (k) return k;
  if (!/^\d{7}$/.test(c || '')) return '';
  const d = +c.slice(0, 2);
  if (c.startsWith('931')) return 'Academia / esporte';
  if (c === '9609208' || c.startsWith('75')) return 'Pet';
  if (d <= 3) return 'Agronegócio'; if (d >= 10 && d <= 33) return 'Indústria'; if (d >= 41 && d <= 43) return 'Construção / reforma';
  return { 45: 'Automotivo', 46: 'Distribuidora', 47: 'Comércio / varejo', 56: 'Alimentação / restaurante', 62: 'Tecnologia', 63: 'Tecnologia', 68: 'Imobiliário', 85: 'Educação / cursos', 86: 'Saúde' }[d] || 'Serviços';
}
