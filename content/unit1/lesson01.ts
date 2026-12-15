import type { LessonSeed } from '../../src/lib/content-types';

// Fonte: Final_Lesson_01/01_Slides/L01_Slides_Final.pptx — aprovado a 28/11/2026, actualização de 30/11/2026
// (56 diapositivos: 39 na apresentação + 17 ocultos). Textos, respostas e áudios transcritos da versão final.
export const lesson01: LessonSeed = {
  slug: 'aula-1',
  code: 'L01',
  title: 'First Day, First Hello',
  kind: 'lesson',
  summary_en: 'First day at Fixe Learning: say hello, say and ask names, check your class (I / you).', summary_pt: 'Primeiro dia na Fixe Learning: cumprimentar, dizer e perguntar o nome, confirmar a turma (I / you).',
  objectives: ['I can say hello.', 'I can say my name.', 'I can ask a name.', 'I can check my class.'],
  source_ref: 'L01_Slides_Final.pptx · aprovado 28/11/2026 (+ 01G-a/01G-b de 30/11/2026)',
  status: 'review',
  review_note: 'Materiais finais aprovados reconciliados. Pendente: legendas/transcrição do excerto de vídeo com som (0:15–0:35) — o som não foi transcrito na produção. Marcas das falas dos diálogos detectadas automaticamente; confirmar de ouvido.',
  activities: [
    {
      slug: 'objectivos', title: 'First Day, First Hello', stage: 'objectives', slides: '1',
      instructions_en: 'Read the lesson goals.', instructions_pt: 'Lê os objectivos da aula.',
      content: {
        type: 'intro', image: 'L01/cover', heading: 'First Day, First Hello',
        text_en: 'It’s Alex and Mia’s first day at Fixe Learning. Meet the characters, watch the video, listen to dialogues and practise every line on your own.', text_pt: 'É o primeiro dia do Alex e da Mia na Fixe Learning. Conhece as personagens, vê o vídeo, ouve diálogos e pratica cada fala sozinho.',
        objectives_en: ['I can say hello.', 'I can say my name.', 'I can ask a name.', 'I can check my class.'],
      },
    },
    {
      slug: 'quem-e', title: 'Who is this?', stage: 'context', slides: '2–4',
      instructions_en: 'Look at each photo. Say who it is, then check.', instructions_pt: 'Observa cada foto. Diz quem é e depois confirma.',
      content: {
        type: 'reveal', steps: [
          { image: 'L01/alex', question: 'Who is this?', answer: 'Alex', model: 'This is Alex.' },
          { image: 'L01/mia', question: 'Who is this?', answer: 'Mia', model: 'This is Mia.' },
          { image: 'L01/teacher_carlos', question: 'Who is this?', answer: 'Teacher Carlos', model: 'This is Teacher Carlos.' },
        ],
      },
    },
    {
      slug: 'hello', title: 'Hello!', stage: 'model', slides: '5',
      instructions_en: 'Read the model. Then answer with your name.', instructions_pt: 'Lê o modelo. Depois responde com o teu nome.',
      content: {
        type: 'speak', image: 'L01/hello_circle',
        steps: [
          { speaker: 'Teacher Carlos', prompt: 'Hello! I’m Carlos. What’s your name?', model: 'Hi! I’m Beatriz.', you: 'Hi! I’m ___.' },
        ],
        note_en: 'Hand on your chest for “I’m”. Type your name to see it in the answer.', note_pt: 'Mão no peito para «I’m». Escreve o teu nome para o veres na resposta.',
      },
    },
    {
      slug: 'video-lugares', title: 'Places', stage: 'comprehension', slides: '6',
      instructions_en: 'Watch the video (no sound). Number the places 1, 2 or 3.', instructions_pt: 'Vê o vídeo (sem som). Numera os lugares: 1, 2 ou 3.',
      content: {
        type: 'video', video: 'L01_Video_Silent', task_en: 'Watch the whole video and number the places.', task_pt: 'Vê o vídeo completo e numera os lugares.',
        questions: [
          { id: 'door', prompt: 'classroom door', image: 'L01/scene_door', options: ['1', '2', '3'], answer: '3' },
          { id: 'reception', prompt: 'reception', image: 'L01/scene_reception', options: ['1', '2', '3'], answer: '1' },
          { id: 'corridor', prompt: 'corridor', image: 'L01/scene_corridor', options: ['1', '2', '3'], answer: '2' },
        ],
        captionsNote_en: 'This video has no sound, so it needs no captions.', captionsNote_pt: 'Este vídeo não tem som; não precisa de legendas.',
      },
    },
    {
      slug: 'video-quem', title: 'Who are they?', stage: 'comprehension', slides: '7',
      instructions_en: 'Watch the clip with sound. Who are the two people in the corridor?', instructions_pt: 'Vê o excerto com som. Quem são as duas pessoas no corredor?',
      content: {
        type: 'video', video: 'L01_Video_Extract', task_en: 'Watch and listen. Who are they?', task_pt: 'Vê e ouve. Quem são?',
        questions: [
          { id: 'man', prompt: 'The man is…', options: ['Alex', 'Mateus', 'Carlos'], answer: 'Alex' },
          { id: 'woman', prompt: 'The woman is…', options: ['Nia', 'Mia', 'Beatriz'], answer: 'Mia' },
        ],
        captionsNote_en: 'Captions for this video are not approved yet. The task does not depend on the exact words.', captionsNote_pt: 'As legendas deste vídeo ainda não estão aprovadas. A tarefa não depende das palavras exactas.',
      },
    },
    {
      slug: 'nome-secreto', title: 'Your secret name', stage: 'practice', slides: '8',
      instructions_en: 'Your secret name is Sara. Answer Mia, then ask the question yourself.', instructions_pt: 'O teu nome secreto é Sara. Responde à Mia e depois faz tu a pergunta.',
      content: {
        type: 'speak', image: 'L01/secret_name', card: { title: 'Secret name', lines: ['Sara'] },
        steps: [
          { speaker: 'Mia', prompt: 'What’s your name?', audio: 'L01_Repeat_01D', cue: 0, model: 'I’m Sara.' },
          { speaker: 'You', prompt: 'Agora pergunta tu o nome (em voz alta).', model: 'What’s your name?' },
        ],
      },
    },
    {
      slug: 'quem-e-nia', title: 'Who is this?', stage: 'context', slides: '9',
      instructions_en: 'Who is it? Say it, then check.', instructions_pt: 'Quem é? Diz e depois confirma.',
      content: { type: 'reveal', steps: [{ image: 'L01/nia', question: 'Who is this?', answer: 'Nia', model: 'This is Nia.' }] },
    },
    {
      slug: 'dialogos-b-a', title: 'Dialogues B and A', stage: 'comprehension', slides: '10–14 (transcrições 48–49)',
      instructions_en: 'Listen to each dialogue and choose the answer.', instructions_pt: 'Ouve cada diálogo e escolhe a resposta.',
      content: {
        type: 'choice', transcriptAfter: true,
        items: [
          { id: 'b-name', prompt: 'Dialogue B · Name?', audio: 'L01_Dialogue_B', options: ['Alex', 'Paulo'], answer: 'Alex' },
          { id: 'b-class', prompt: 'Dialogue B · Class?', audio: 'L01_Dialogue_B', options: ['1', '2'], answer: '2' },
          { id: 'a-name', prompt: 'Dialogue A · Receptionist?', audio: 'L01_Dialogue_A', options: ['Nia', 'Mia'], answer: 'Nia' },
          { id: 'a-class', prompt: 'Dialogue A · Class?', audio: 'L01_Dialogue_A', image: 'L01/nia_alex_reception', options: ['1', '2'], answer: '2', explain: 'Nia: “Are you in Class Two?” – Alex: “Yes, I am.”' },
        ],
      },
    },
    {
      slug: 'ouvir-repetir', title: 'Listen and repeat', stage: 'model', slides: '15 (transcrição 50)',
      instructions_en: 'Listen and repeat in the pause. Say “Yes, I am.” (not “Yes, I’m.”)', instructions_pt: 'Ouve e repete na pausa. Diz «Yes, I am.» (não «Yes, I’m.»).',
      content: { type: 'listen_repeat', audio: 'L01_Repeat_01D', image: 'L01/alex_mia_corridor', tip_en: 'name’s = name is · “Are you in Class Two?” goes up at the end.', tip_pt: 'name’s = name is · «Are you in Class Two?» sobe no fim.' },
    },
    {
      slug: 'numeros', title: 'Numbers 0–10', stage: 'model', slides: '16 (e 47, revisão opcional)',
      instructions_en: 'Tap each number to hear it and repeat. Say “zero” (not “oh”).', instructions_pt: 'Toca em cada número para o ouvires e repete. Diz «zero» (não «oh»).',
      content: {
        type: 'listen_repeat', audio: 'L01_Numbers',
        words: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'].map((w, i) => ({ label: String(i), sub: w, cue: i })),
      },
    },
    {
      slug: 'ditado', title: 'Listen and write', stage: 'practice', slides: '17',
      instructions_en: 'Listen and type the number in digits.', instructions_pt: 'Ouve e escreve o número em algarismos.',
      content: {
        type: 'typed', audio: 'L01_Dictation',
        items: [
          { id: 'a', prompt: 'a.', audio: 'L01_Dictation', cue: 0, answer: ['0', 'zero'], kind: 'number' },
          { id: 'b', prompt: 'b.', audio: 'L01_Dictation', cue: 1, answer: ['3', 'three'], kind: 'number' },
          { id: 'c', prompt: 'c.', audio: 'L01_Dictation', cue: 2, answer: ['5', 'five'], kind: 'number' },
          { id: 'd', prompt: 'd.', audio: 'L01_Dictation', cue: 3, answer: ['8', 'eight'], kind: 'number' },
          { id: 'e', prompt: 'e.', audio: 'L01_Dictation', cue: 4, answer: ['10', 'ten'], kind: 'number' },
        ],
      },
    },
    {
      slug: 'cracha', title: 'My first name and my class', stage: 'model', slides: '18',
      instructions_en: 'Look at Teacher Carlos’s badge. Listen and repeat.', instructions_pt: 'Olha para o crachá do Teacher Carlos. Ouve e repete.',
      content: { type: 'listen_repeat', audio: 'L01_Pronunciation_Name', image: 'L01/carlos_badge', tip_en: 'Words: first name · name badge · class. “What’s your NAME?”', tip_pt: 'Palavras: first name · name badge · class. «What’s your NAME?»' },
    },
    {
      slug: 'gramatica-im', title: 'I’m · You’re · Are you…?', stage: 'model', slides: '19',
      instructions_en: 'Study the three patterns. Say the examples with your name and class.', instructions_pt: 'Estuda os três padrões. Diz os exemplos com o teu nome e a tua turma.',
      content: {
        type: 'grammar', panels: [
          { title: 'I’m', rows: ['Hi! I’m Alex.', 'My name’s Alex.'], note: 'I’m = I am' },
          { title: 'You’re', rows: ['You’re in Class One.'], note: 'You’re = you are' },
          { title: 'Are you…?', rows: ['Are you in Class Two?', 'Yes, I am.'], note: 'Short answer: «Yes, I am.» (not «Yes, I’m.»)' },
        ],
      },
    },
    {
      slug: 'completar', title: 'Complete and say', stage: 'practice', slides: '20',
      instructions_en: 'Complete each sentence. Use the short form in sentence 5.', instructions_pt: 'Completa cada frase. Usa a forma curta na frase 5.',
      content: {
        type: 'gapfill', bank: ['I’m', 'your', 'Are', 'am', '’re'],
        items: [
          { id: '1', before: 'Hi!', after: 'Alex.', answer: ['I’m'] },
          { id: '2', before: 'What’s', after: 'name?', answer: ['your'] },
          { id: '3', before: '', after: 'you in Class Two?', answer: ['Are'] },
          { id: '4', before: 'Yes, I', after: '.', answer: ['am'] },
          { id: '5', before: 'You', after: 'in Class One.', answer: ['’re', 're'] },
        ],
      },
    },
    {
      slug: 'negativa-perguntas', title: 'Negative and questions', stage: 'model', slides: '21',
      instructions_en: 'Study the table, then read Mia and Alex’s example.', instructions_pt: 'Estuda a tabela e depois lê o exemplo da Mia e do Alex.',
      content: {
        type: 'grammar',
        table: { head: ['', 'Positive', 'Negative', 'Question', 'Short answers'], rows: [['I', 'I’m', 'I’m not', 'Am I …?', 'Yes, I am. / No, I’m not.'], ['you', 'You’re', 'You aren’t', 'Are you …?', 'Yes, I am. / No, I’m not.']] },
        example: [{ s: 'Mia', t: 'Are you in Class One, Alex?' }, { s: 'Alex', t: 'No, I’m not. I’m in Class Two.' }],
        rule: 'Negative = am / are + not. Question = verb first: Are you …?',
      },
    },
    {
      slug: 'im-not', title: 'I’m not · You aren’t', stage: 'practice', slides: '22',
      instructions_en: 'Complete. The photo shows who is speaking.', instructions_pt: 'Completa. A foto mostra quem fala.',
      content: {
        type: 'gapfill', bank: ['’m not', 'aren’t', 'Are', 'am'],
        items: [
          { id: '1', image: 'L01/alex', speaker: 'Alex', before: 'I', after: 'in Class One. I’m in Class Two.', answer: ['’m not', 'm not', 'am not'] },
          { id: '2', image: 'L01/mia', speaker: 'Mia', before: 'You', after: 'in Class One, Alex.', answer: ['aren’t', 'are not'] },
          { id: '3', image: 'L01/mateus', speaker: 'Mateus', before: 'I', after: 'Alex. I’m Mateus.', answer: ['’m not', 'm not', 'am not'] },
          { id: '4', image: 'L01/nia', speaker: 'Nia', before: '', after: 'you Beatriz?', answer: ['Are'] },
          { id: '5', image: 'L01/beatriz', speaker: 'Beatriz', before: 'Yes, I', after: '.', answer: ['am'] },
        ],
      },
    },
    {
      slug: 'sim-ou-nao', title: 'Yes or no?', stage: 'practice', slides: '23',
      instructions_en: 'Answer for the person in the photo. Use short answers.', instructions_pt: 'Responde pela pessoa da foto. Usa respostas curtas.',
      content: {
        type: 'choice',
        items: [
          { id: '1', prompt: 'Are you Mia?', image: 'L01/mia', options: ['Yes, I am.', 'No, I’m not.', 'Yes, I’m.'], answer: 'Yes, I am.' },
          { id: '2', prompt: 'Are you in Class One?', image: 'L01/alex', options: ['Yes, I am.', 'No, I’m not.', 'Yes, I’m.'], answer: 'No, I’m not.' },
          { id: '3', prompt: 'Are you Alex?', image: 'L01/mateus', options: ['Yes, I am.', 'No, I’m not.', 'Yes, I’m.'], answer: 'No, I’m not.' },
          { id: '4', prompt: 'Are you the receptionist?', image: 'L01/nia', options: ['Yes, I am.', 'No, I’m not.', 'Yes, I’m.'], answer: 'Yes, I am.', explain: '“Yes, I’m.” is wrong: the positive short answer uses “I am”.', explain_pt: '«Yes, I’m.» está errado: a resposta curta positiva usa «I am».' },
        ],
      },
    },
    {
      slug: 'cracha-mia', title: 'Mia’s badge', stage: 'comprehension', slides: '24',
      instructions_en: 'Read Mia’s badge and answer.', instructions_pt: 'Lê o crachá da Mia e responde.',
      content: {
        type: 'typed', image: 'L01/mia_badge',
        items: [
          { id: 'first', prompt: 'What’s her first name?', answer: ['Mia'], kind: 'comprehension' },
          { id: 'class', prompt: 'Which class?', answer: ['2', 'two', 'class 2', 'class two'], kind: 'number' },
        ],
      },
    },
    {
      slug: 'porta-sala', title: 'At the classroom door', stage: 'practice', slides: '25 (transcrição 51)',
      instructions_en: 'Listen to the dialogue, then role-play both parts.', instructions_pt: 'Ouve o diálogo e depois faz o role-play nos dois papéis.',
      content: { type: 'dialogue', audio: 'L01_Dialogue_C', image: 'L01/classroom_door', roleplay: true, roles: ['Mia', 'Alex'] },
    },
    {
      slug: 'rececao', title: 'At the welcome desk', stage: 'practice', slides: '26 (transcrição 52)',
      instructions_en: 'Listen at reception, then role-play Nia and Alex.', instructions_pt: 'Ouve na recepção e depois faz o role-play da Nia e do Alex.',
      content: { type: 'dialogue', audio: 'L01_Dialogue_E', image: 'L01/welcome_desk', roleplay: true, roles: ['Nia', 'Alex'] },
    },
    {
      slug: 'beatriz-mateus', title: 'Who is this?', stage: 'context', slides: '27–28',
      instructions_en: 'Two more classmates. Who are they?', instructions_pt: 'Mais dois colegas. Quem são?',
      content: {
        type: 'reveal', steps: [
          { image: 'L01/beatriz', question: 'Who is this?', answer: 'Beatriz', model: 'This is Beatriz.' },
          { image: 'L01/mateus', question: 'Who is this?', answer: 'Mateus', model: 'This is Mateus.' },
        ],
      },
    },
    {
      slug: 'encontra-turma', title: 'Find your class', stage: 'practice', slides: '29',
      instructions_en: 'Your card: Mateus · Class 2. Answer your classmate.', instructions_pt: 'O teu cartão: Mateus · Class 2. Responde ao colega.',
      content: {
        type: 'speak', image: 'L01/beatriz_mateus', card: { title: 'Role card', lines: ['Name: Mateus', 'Class: 2'] },
        steps: [
          { speaker: 'Partner', prompt: 'Hi! What’s your name?', model: 'I’m Mateus. Nice to meet you.' },
          { speaker: 'Partner', prompt: 'Are you in Class Two?', model: 'Yes, I am.' },
          { speaker: 'You', prompt: 'Agora pergunta tu: o nome e a turma do colega.', model: 'What’s your name? · Are you in Class Two?' },
        ],
      },
    },
    {
      slug: 'balcao-boas-vindas', title: 'Welcome Desk', stage: 'practice', slides: '30–31',
      instructions_en: 'Read Nia and Mateus’s conversation and complete the badge.', instructions_pt: 'Lê a conversa da Nia com o Mateus e completa o crachá.',
      content: {
        type: 'form', image: 'L01/nia_mateus', title: 'NAME BADGE', host: 'Nia', guest: 'Mateus',
        steps: [
          { ask: { s: 'Nia', t: 'Hello! What’s your name?' }, reply: { s: 'Mateus', t: 'I’m Mateus.' }, field: { key: 'first', label: 'FIRST NAME', answer: ['Mateus'], kind: 'comprehension' } },
          { ask: { s: 'Nia', t: 'Are you in Class Two?' }, reply: { s: 'Mateus', t: 'Yes, I am.' }, field: { key: 'class', label: 'CLASS', answer: ['2', 'two', 'class 2', 'class two'], kind: 'comprehension' } },
        ],
        swap: {
          card: { key: 'you', image: 'L01/blank_badge', first: '', surname: '', country: '' },
          questions: [
            { t: '1 Hello · 2 Name? · 3 Class? · 4 Write · 5 Bye — agora és tu o recepcionista: diz as cinco etapas em voz alta.', model: 'Hello! What’s your name? … Are you in Class Two? … Thank you. See you!' },
          ],
        },
      },
    },
    {
      slug: 'revisao', title: 'Words and useful phrases', stage: 'review', slides: '32–35',
      instructions_en: 'Review the words and phrases. Say each one.', instructions_pt: 'Revê as palavras e expressões. Diz cada uma.',
      content: {
        type: 'review', groups: [
          { title: 'Words', items: ['name', 'first name', 'name badge', 'class', 'reception', 'corridor', 'classroom'] },
          { title: 'Hello and names', items: ['Hi! / Good morning.', 'What’s your name?', 'I’m ____. / My name’s ____.', 'Nice to meet you. / Nice to meet you, too.'] },
          { title: 'Class', items: ['Are you in Class Two?', 'Yes, I am. / No, I’m in Class ____.'] },
          { title: 'Help and goodbye', items: ['Can you say that again, please?', 'See you! / Bye!'] },
        ],
      },
    },
    {
      slug: 'i-can', title: 'I can…', stage: 'review', slides: '36',
      instructions_en: 'Tick what you can do. Say an example of each.', instructions_pt: 'Marca o que já consegues fazer. Diz um exemplo de cada.',
      content: { type: 'checklist', image: 'L01/blank_badge', items: ['I can say hello.', 'I can say my name.', 'I can ask a name.', 'I can check my class.'] },
    },
    {
      slug: 'depois-aula', title: 'After class', stage: 'review', slides: '37',
      instructions_en: 'Make your badge: write your name and class, then say it.', instructions_pt: 'Faz o teu crachá: escreve o teu nome e a tua turma e depois diz.',
      content: {
        type: 'write', image: 'L01/after_class',
        fields: [{ label: 'First name', prefix: 'Hi, I’m', placeholder: 'your name' }, { label: 'Class', prefix: 'I’m in Class', placeholder: 'One / Two' }],
        model: ['Hi, I’m Alex. I’m in Class Two.'],
      },
    },
    // Extensão opcional (diapositivos ocultos 40–47; não conta para a conclusão)
    {
      slug: 'extra-a-new-face', title: 'Extra · A New Face', stage: 'extension', required: false, slides: '41–42 (transcrição 55)',
      instructions_en: 'Optional. Listen to Mia and Beatriz, then role-play both parts.', instructions_pt: 'Opcional. Ouve a Mia e a Beatriz e faz o role-play nos dois papéis.',
      content: { type: 'dialogue', audio: 'L01_Extra_A', image: 'L01/alex_mia_corridor', roleplay: true, roles: ['Mia', 'Beatriz'] },
    },
    {
      slug: 'extra-class-one-two', title: 'Extra · Class One or Two?', stage: 'extension', required: false, slides: '43–44 (transcrição 56)',
      instructions_en: 'Optional. Listen to Alex and Mateus, then role-play.', instructions_pt: 'Opcional. Ouve o Alex e o Mateus e faz o role-play.',
      content: { type: 'dialogue', audio: 'L01_Extra_B', image: 'L01/is_this_my_class', roleplay: true, roles: ['Alex', 'Mateus'] },
    },
    {
      slug: 'extra-dialogo-d', title: 'Extra · Is this my class?', stage: 'extension', required: false, slides: '45 (transcrição 53)',
      instructions_en: 'Optional. Dialogue D: listen and role-play.', instructions_pt: 'Opcional. Diálogo D: ouve e faz o role-play.',
      content: { type: 'dialogue', audio: 'L01_Dialogue_D', image: 'L01/is_this_my_class', roleplay: true, roles: ['Mia', 'Alex'] },
    },
    {
      slug: 'extra-dialogo-f', title: 'Extra · In the classroom', stage: 'extension', required: false, slides: '46 (transcrição 54)',
      instructions_en: 'Optional. Dialogue F: listen and role-play.', instructions_pt: 'Opcional. Diálogo F: ouve e faz o role-play.',
      content: { type: 'dialogue', audio: 'L01_Dialogue_F', image: 'L01/in_the_classroom', roleplay: true, roles: ['Alex', 'Mia'] },
    },
  ],
  slideMap: [
    { slide: '38', target: 'Ecrã «O que se segue?» no fim da aula: Extensão opcional ou Terminar.' },
    { slide: '39', target: 'Ecrã de conclusão da aula (contactos, site e WhatsApp Portugal).' },
    { slide: '40', target: 'Secção «Extensão opcional» na lista de actividades.' },
    { slide: '47', target: 'Actividade «Numbers 0–10» (revisão disponível a qualquer momento).' },
    { slide: '48–56', target: 'Painel «Transcrição» de cada actividade (aberto a pedido ou depois da tarefa).' },
  ],
};
