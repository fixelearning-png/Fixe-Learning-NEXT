import type { GuestCard, LessonSeed } from '../../src/lib/content-types';

const card = (key: string, first: string, surname: string, country: string): GuestCard => ({ key, image: `SC01/card_${key}`, first, surname, country });
const C = {
  sara: card('sara_dias', 'Sara', 'DIAS', 'Cape Verde'),
  ines: card('ines_costa', 'Inês', 'COSTA', 'Portugal'),
  joana: card('joana_mota', 'Joana', 'MOTA', 'Mozambique'),
  paulo: card('paulo_melo', 'Paulo', 'MELO', 'Brazil'),
  daniel: card('daniel_pires', 'Daniel', 'PIRES', 'Portugal'),
  alex: card('alex_lima', 'Alex', 'LIMA', 'Angola'),
  saraCosta: card('sara_costa', 'Sara', 'COSTA', 'Portugal'),
};
const REG = 'SC01_Registration'; // marcas: 0 first name? · 2 surname? · 4 spell? · 5 L–I–M–A · 6 say again? · 7 L–I–M–A · 8 read back + where from? · 9 Angola

// Fonte: Final_Social_Club_01/01_Slides/SC01_Could_You_Spell_That.pptx — versão final v8 aprovada a 14/12/2026.
// Esta versão já incorpora a revisão (Fixe_Learning_SC01_Revision_Claude.zip) e a extensão de speaking
// (Fixe_Learning_SC01_Speaking_Extension.zip); o PPTX «Analised» foi usado só como base de comparação.
export const socialClub01: LessonSeed = {
  slug: 'social-club-1',
  code: 'SC01',
  title: 'Could You Spell That?',
  kind: 'social_club',
  summary_en: 'Conversation café in Luanda: register a guest, spell and check a surname, introduce someone.', summary_pt: 'Café de conversação em Luanda: inscrever um convidado, soletrar e confirmar o apelido, apresentar alguém.',
  objectives: ['I can ask and spell a surname.', 'I can ask someone to repeat.', 'I can check the spelling.', 'I can register and introduce a guest.'],
  source_ref: 'SC01_Could_You_Spell_That.pptx · v8 aprovada 14/12/2026',
  status: 'review',
  review_note: 'Em revisão: falta o áudio do alfabeto (diapositivo 6 não tem áudio aprovado); marcas das falas do diálogo de inscrição por confirmar de ouvido; modelos de estrutura dos cartões de conversa propostos pela plataforma.',
  activities: [
    {
      slug: 'missao', title: 'Could You Spell That?', stage: 'objectives', slides: '1',
      instructions_en: 'Your mission: sign up for a conversation café in Luanda, check how your surname is spelt and introduce another guest.', instructions_pt: 'A tua missão: inscrever-te num café de conversação em Luanda, confirmar a grafia do apelido e apresentar outro convidado.',
      content: {
        type: 'intro', image: 'SC01/cover', heading: 'Could You Spell That?',
        text_en: 'Social Club 1 · conversation practice. Listen, spell, fill in a form and introduce a guest.', text_pt: 'Social Club 1 · prática de conversação. Ouve, soletra, preenche uma ficha e apresenta um convidado.',
        mission_en: 'Sign up for a conversation café in Luanda, check the spelling of your surname and introduce another guest.', mission_pt: 'Inscrever-te num café de conversação em Luanda, confirmar a grafia do apelido e apresentar outro convidado.',
        objectives_en: ['I can ask and spell a surname.', 'I can ask someone to repeat.', 'I can check the spelling.', 'I can register and introduce a guest.'],
      },
    },
    {
      slug: 'say-hello', title: 'Say hello', stage: 'context', slides: '2',
      instructions_en: 'Alex and Mia are at a café. Answer each question with your details.', instructions_pt: 'O Alex e a Mia estão num café. Responde a cada pergunta com os teus dados.',
      content: {
        type: 'speak', image: 'SC01/terrace',
        steps: [
          { speaker: 'Mia', prompt: 'Hi! What’s your first name?', model: 'I’m ___.', you: 'I’m ___.' },
          { speaker: 'Mia', prompt: 'Where are you from?', model: 'I’m from ___. And you?' },
        ],
      },
    },
    {
      slug: 'paises', title: 'Oral quiz', stage: 'comprehension', slides: '3–5 (transcrições 55–56)',
      instructions_en: 'Answer the three questions. For 2 and 3, listen first.', instructions_pt: 'Responde às três perguntas. Na 2 e na 3, ouve primeiro.',
      content: {
        type: 'choice', transcriptAfter: true,
        items: [
          { id: 'flag', prompt: 'What country is it?', image: 'SC01/flag_angola', options: ['Angola', 'Mozambique', 'Brazil'], answer: 'Angola', explain: 'It’s Angola. · I’m from Angola. / He’s from Angola.' },
          { id: 'joana', prompt: 'Where is she from? (Joana)', image: 'SC01/joana', audio: 'SC01_Joana', options: ['She’s from Mozambique.', 'She’s from Cape Verde.', 'He’s from Mozambique.'], answer: 'She’s from Mozambique.', explain: 'Joana is Mozambican.' },
          { id: 'paulo', prompt: 'Where is he from? (Paulo)', image: 'SC01/paulo', audio: 'SC01_Paulo', options: ['He’s from Portugal.', 'He’s from Brazil.', 'He’s from Cape Verde.'], answer: 'He’s from Brazil.', explain: 'Paulo is Brazilian.' },
        ],
      },
    },
    {
      slug: 'letras', title: 'Say the letters', stage: 'model', slides: '6',
      instructions_en: 'Say the alphabet in groups of three. Watch A · E · I, G · J and Z (“zed”).', instructions_pt: 'Diz o alfabeto em grupos de três. Atenção a A · E · I, G · J e Z («zed»).',
      content: {
        type: 'review', groups: [
          { title: 'Alphabet', items: ['A B C', 'D E F', 'G H I', 'J K L', 'M N O', 'P Q R', 'S T U', 'V W X', 'Y Z'] },
          { title: 'Careful!', items: ['A /eɪ/ · E /iː/ · I /aɪ/', 'G /dʒiː/ · J /dʒeɪ/', 'Z = “zed”'] },
        ],
      },
    },
    {
      slug: 'lima-lema', title: 'Listen and choose', stage: 'comprehension', slides: '7 (transcrição 57)',
      instructions_en: 'Listen to Alex spell his surname. LIMA or LEMA?', instructions_pt: 'Ouve o Alex a soletrar o apelido. LIMA ou LEMA?',
      content: {
        type: 'choice', image: 'SC01/spelling', transcriptAfter: true,
        items: [{ id: 'surname', prompt: 'What’s Alex’s surname?', audio: 'SC01_Lima', options: ['LIMA', 'LEMA'], answer: 'LIMA', explain: 'L – I – M – A (I, not E).', explain_pt: 'L – I – M – A (I, não E).' }],
      },
    },
    {
      slug: 'quem-soletra', title: 'Who spells?', stage: 'context', slides: '8',
      instructions_en: 'Sara has the guest card. Who spells and who asks?', instructions_pt: 'A Sara tem o cartão de convidado. Quem soletra e quem pergunta?',
      content: {
        type: 'choice', image: 'SC01/sara_card', feedbackOnly: true,
        items: [
          { id: 'card', prompt: 'Who has the card?', options: ['Student A', 'Student B'], answer: 'Student B' },
          { id: 'asks', prompt: 'Who asks and checks?', options: ['Student A', 'Student B'], answer: 'Student A' },
        ],
      },
    },
    {
      slug: 'soletrar-apelido', title: 'Spell your surname', stage: 'practice', slides: '9–13',
      instructions_en: 'Watch the model. Then spell your card’s surname. Finally, be the host and write the letters.', instructions_pt: 'Vê o modelo. Depois soletra o apelido do teu cartão. No fim, és o anfitrião e escreves as letras.',
      content: {
        type: 'spell_cards',
        model: [
          { s: 'A', t: 'How do you spell your surname?' }, { s: 'B', t: 'D – I – A – S.' },
          { s: 'A', t: 'Can you say that again, please?' }, { s: 'B', t: 'D – I – A – S.' },
          { s: 'A', t: 'D – I – A – S. Is that right?' }, { s: 'B', t: 'Yes, that’s right.' },
        ],
        askAudio: { audio: REG, cues: [4, 6] },
        cards: [C.joana, C.daniel, C.ines, C.paulo],
        hostTask: { audio: REG, cue: 5, answer: ['LIMA', 'L-I-M-A'], prompt: 'Now you are the host. Listen to Alex and type his surname.', prompt_pt: 'Agora és o anfitrião. Ouve o Alex e escreve o apelido.' },
      },
    },
    {
      slug: 'ouvir-apelido', title: 'Listen for the surname', stage: 'comprehension', slides: '14',
      instructions_en: 'Mia registers Alex. Listen once and type Alex’s surname.', instructions_pt: 'A Mia inscreve o Alex. Ouve uma vez e escreve o apelido do Alex.',
      content: {
        type: 'typed', image: 'SC01/registration', audio: REG,
        items: [{ id: 'surname', prompt: 'What’s his surname?', audio: REG, answer: ['Lima'], kind: 'comprehension' }],
      },
    },
    {
      slug: 'confirmar-soletracao', title: 'Check the spelling', stage: 'model', slides: '15 (transcrição 58)',
      instructions_en: 'Listen again and read. Notice “Can you say that again, please?”. Then role-play both parts.', instructions_pt: 'Ouve outra vez e lê. Repara em «Can you say that again, please?». Depois faz o role-play nos dois papéis.',
      content: { type: 'dialogue', audio: REG, image: 'SC01/registration', roleplay: true, roles: ['Mia', 'Alex'] },
    },
    {
      slug: 'no-cafe', title: 'At the café', stage: 'context', slides: '16',
      instructions_en: 'Look at the photo: Mia has the form, Alex has the card. Answer.', instructions_pt: 'Observa a foto: a Mia tem a ficha, o Alex tem o cartão. Responde.',
      content: {
        type: 'choice', image: 'SC01/mia_form', feedbackOnly: true,
        items: [
          { id: 'asks', prompt: 'Who asks the questions?', options: ['Mia – the host', 'Alex – the guest'], answer: 'Mia – the host' },
          { id: 'writes', prompt: 'Who writes the answers?', options: ['Mia – the host', 'Alex – the guest'], answer: 'Mia – the host' },
        ],
      },
    },
    {
      slug: 'registar-convidado', title: 'Register a guest', stage: 'practice', slides: '17–21',
      instructions_en: 'You are the host (Mia). Listen and fill in the form. Then swap: you are the guest.', instructions_pt: 'És a anfitriã (Mia). Ouve e preenche a ficha. Depois troca: és o convidado.',
      content: {
        type: 'form', image: 'SC01/mia_interviews_alex', title: 'GUEST FORM', host: 'Mia', guest: 'Alex',
        steps: [
          { ask: { s: 'Mia', t: 'Hi! What’s your first name?', audio: REG, cue: 0 }, reply: { s: 'Alex', t: 'Alex.', audio: REG, cue: 1 }, field: { key: 'first', label: 'First name', answer: ['Alex'], kind: 'comprehension' } },
          { ask: { s: 'Mia', t: 'What’s your surname?', audio: REG, cue: 2 }, reply: { s: 'Alex', t: 'Lima.', audio: REG, cue: 3 } },
          { ask: { s: 'Mia', t: 'How do you spell your surname?', audio: REG, cue: 4 }, reply: { s: 'Alex', t: 'L – I – M – A.', audio: REG, cue: 5 }, field: { key: 'surname', label: 'Surname', answer: ['Lima'], kind: 'spelling' } },
          { ask: { s: 'Mia', t: 'L – I – M – A. Thank you. Where are you from?', audio: REG, cue: 8 }, reply: { s: 'Alex', t: 'I’m from Angola.', audio: REG, cue: 9 }, field: { key: 'country', label: 'Country', answer: ['Angola'], kind: 'comprehension' } },
        ],
        swap: {
          card: C.joana,
          questions: [
            { t: 'Hi! What’s your first name?', audio: REG, cue: 0, model: 'Joana.' },
            { t: 'What’s your surname?', audio: REG, cue: 2, model: 'Mota.' },
            { t: 'How do you spell your surname?', audio: REG, cue: 4, model: 'M – O – T – A.' },
            { t: 'Can you say that again, please?', audio: REG, cue: 6, model: 'M – O – T – A.' },
            { t: 'Where are you from?', model: 'I’m from Mozambique.' },
          ],
        },
      },
    },
    {
      slug: 'apresentar-alguem', title: 'Introduce someone', stage: 'model', slides: '22 (transcrição 59)',
      instructions_en: 'Listen to Mia introduce Joana to Alex. Role-play as Mia and as Alex.', instructions_pt: 'Ouve a Mia a apresentar a Joana ao Alex. Faz o role-play como Mia e como Alex.',
      content: { type: 'dialogue', audio: 'SC01_Introduce', image: 'SC01/trio', roleplay: true, roles: ['Mia', 'Alex'] },
    },
    {
      slug: 'quem-apresenta', title: 'Who introduces?', stage: 'context', slides: '23',
      instructions_en: 'Check the roles in the introduction.', instructions_pt: 'Confirma os papéis da apresentação.',
      content: {
        type: 'choice', image: 'SC01/alex_mia_joana', feedbackOnly: true,
        items: [
          { id: 'introduces', prompt: 'Who introduces Joana?', options: ['Mia', 'Alex', 'Joana'], answer: 'Mia' },
          { id: 'spelling', prompt: 'Who asks the spelling?', options: ['Mia', 'Alex', 'Joana'], answer: 'Alex' },
        ],
      },
    },
    {
      slug: 'apresentar-convidado', title: 'Introduce your guest', stage: 'practice', slides: '24–25',
      instructions_en: 'Introduce your guest (Alex): “This is … He’s from …” and spell the surname.', instructions_pt: 'Apresenta o teu convidado (Alex): «This is … He’s from …» e soletra o apelido.',
      content: {
        type: 'write', image: 'SC01/cafe',
        fields: [
          { label: 'Introduce', prefix: 'This is', placeholder: 'Alex' },
          { label: 'Country', prefix: 'He’s from', placeholder: 'Angola' },
          { label: 'Spell the surname', prefix: '', placeholder: 'L – I – M – A' },
        ],
        model: ['This is Alex. He’s from Angola.', 'How do you spell his surname? — L – I – M – A. Thank you!'],
        note_en: 'Model: This is Joana. She’s from Mozambique. M – O – T – A. Use he for men, she for women.', note_pt: 'Modelo: This is Joana. She’s from Mozambique. M – O – T – A. He para homens, she para mulheres.',
      },
    },
    {
      slug: 'desafio-final', title: 'Final challenge', stage: 'review', slides: '26',
      instructions_en: 'New card: Inês Costa, Portugal. 60 seconds: do the whole registration out loud and tick each step.', instructions_pt: 'Cartão novo: Inês Costa, Portugal. 60 segundos: faz a inscrição completa em voz alta e marca cada passo.',
      content: {
        type: 'checklist', image: 'SC01/card_ines_costa', timer_s: 60,
        items: ['Ask the surname.', 'Spell it.', 'Ask: Can you say that again, please?', 'Check: C – O – S – T – A. Is that right?'],
      },
    },
    // Extensão opcional (disponível depois da prática principal)
    {
      slug: 'extra-1-mistery', title: 'Extra 1 · Spell the mystery surname', stage: 'extension', required: false, slides: '28–31',
      instructions_en: 'Optional. Spell each card’s surname and confirm.', instructions_pt: 'Opcional. Soletra o apelido de cada cartão e confirma.',
      content: {
        type: 'spell_cards',
        model: [{ s: 'A', t: 'How do you spell your surname?' }, { s: 'B', t: '… – … – … – …' }, { s: 'A', t: '… Is that right?' }, { s: 'B', t: 'Yes, that’s right. / No, it’s …' }],
        askAudio: { audio: REG, cues: [4, 6] },
        cards: [C.daniel, C.sara, C.alex, C.paulo],
      },
    },
    {
      slug: 'extra-2-ficha', title: 'Extra 2 · Check the guest form', stage: 'extension', required: false, slides: '32–33',
      instructions_en: 'Optional. The form says “Alex · LEMA · Angola”. Find the mistake.', instructions_pt: 'Opcional. A ficha diz «Alex · LEMA · Angola». Encontra o erro.',
      content: {
        type: 'choice', image: 'SC01/card_alex_lima',
        items: [
          { id: 'mistake', prompt: 'Form: Alex · LEMA · Angola. What’s the mistake?', options: ['The first name', 'The surname', 'The country'], answer: 'The surname' },
          { id: 'correct', prompt: 'L – E – M – A. Is that right?', options: ['Yes, that’s right.', 'No, it’s L – I – M – A.'], answer: 'No, it’s L – I – M – A.' },
        ],
      },
    },
    {
      slug: 'extra-3-novo', title: 'Extra 3 · Register a new guest', stage: 'extension', required: false, slides: '34',
      instructions_en: 'Optional. “Be yourself!” Fill in the form with your details and say the answers.', instructions_pt: 'Opcional. «Be yourself!» Preenche a ficha com os teus dados e diz as respostas.',
      content: {
        type: 'write', image: 'SC01/host_form',
        fields: [
          { label: 'First name', prefix: 'I’m', placeholder: 'first name' },
          { label: 'Surname (spell it)', prefix: 'My surname is', placeholder: 'S – O – U – S – A' },
          { label: 'Country', prefix: 'I’m from', placeholder: 'country' },
        ],
        model: ['I’m Carla. My surname is Sousa: S – O – U – S – A. I’m from Angola.'],
      },
    },
    {
      slug: 'extra-4-meu-convidado', title: 'Extra 4 · Meet my guest', stage: 'extension', required: false, slides: '35',
      instructions_en: 'Optional. Introduce Joana and answer the follow-up question.', instructions_pt: 'Opcional. Apresenta a Joana e responde à pergunta seguinte.',
      content: {
        type: 'speak', image: 'SC01/alex_mia_joana', card: { title: 'Your form', lines: ['Joana', 'MOTA', 'Mozambique'] },
        steps: [
          { speaker: 'You', prompt: 'Apresenta o convidado da tua ficha.', model: 'This is Joana. She’s from Mozambique.' },
          { speaker: 'Partner', prompt: 'How do you spell her surname?', model: 'M – O – T – A.' },
        ],
      },
    },
    {
      slug: 'extra-5-sara', title: 'Extra 5 · Find the right guest', stage: 'extension', required: false, slides: '36–37',
      instructions_en: 'Optional. There are two guests called Sara. Find Sara from Cape Verde.', instructions_pt: 'Opcional. Há duas convidadas chamadas Sara. Procura a Sara de Cabo Verde.',
      content: {
        type: 'choice', image: 'SC01/sara_card',
        items: [
          { id: 'which', prompt: 'Where is Sara from? — Find Sara from Cape Verde.', options: ['Sara Dias', 'Sara Costa'], answer: 'Sara Dias' },
          { id: 'spell', prompt: 'What’s her surname? How do you spell it?', options: ['D – I – A – S', 'C – O – S – T – A', 'D – I – A – Z'], answer: 'D – I – A – S' },
        ],
      },
    },
    {
      slug: 'extra-d1', title: 'Model dialogue 1 · Alex meets Mia', stage: 'extension', required: false, slides: '38 (guião 61)',
      instructions_en: 'Optional. Read the dialogue (no approved audio) and role-play both parts.', instructions_pt: 'Opcional. Lê o diálogo (sem áudio aprovado) e faz o role-play nos dois papéis.',
      content: {
        type: 'dialogue', image: 'SC01/alex_mia', roleplay: true, roles: ['Alex', 'Mia'],
        lines: [
          { s: 'Alex', t: 'Hi! I’m Alex. What’s your name?' }, { s: 'Mia', t: 'I’m Mia. Nice to meet you.' },
          { s: 'Alex', t: 'Nice to meet you, too. Are you in Class Two?' }, { s: 'Mia', t: 'Yes, I am. Are you in Class Two, too?' },
          { s: 'Alex', t: 'Yes, I am. See you in class!' }, { s: 'Mia', t: 'See you!' },
        ],
      },
    },
    {
      slug: 'extra-d2', title: 'Model dialogue 2 · Two classmates look at a photo', stage: 'extension', required: false, slides: '39 (guião 61)',
      instructions_en: 'Optional. Read the dialogue and role-play.', instructions_pt: 'Opcional. Lê o diálogo e faz o role-play.',
      content: {
        type: 'dialogue', image: 'SC01/joana_photo', roleplay: true, roles: ['Mia', 'Alex'],
        lines: [
          { s: 'Mia', t: 'Alex, where are you from?' }, { s: 'Alex', t: 'I’m from Angola. And you?' }, { s: 'Mia', t: 'I’m from Portugal.' },
          { s: 'Alex', t: 'Is that Joana?' }, { s: 'Mia', t: 'Yes, it is.' }, { s: 'Alex', t: 'Where is she from?' }, { s: 'Mia', t: 'She’s from Mozambique.' },
        ],
      },
    },
    {
      slug: 'extra-d3', title: 'Model dialogue 3 · Mia registers Alex', stage: 'extension', required: false, slides: '40 (guião 61)',
      instructions_en: 'Optional. Read the dialogue and role-play.', instructions_pt: 'Opcional. Lê o diálogo e faz o role-play.',
      content: {
        type: 'dialogue', image: 'SC01/mia_registers_alex', roleplay: true, roles: ['Mia', 'Alex'],
        lines: [
          { s: 'Mia', t: 'Hi! What’s your first name?' }, { s: 'Alex', t: 'Alex.' }, { s: 'Mia', t: 'And what’s your surname?' }, { s: 'Alex', t: 'Lima.' },
          { s: 'Mia', t: 'How do you spell it?' }, { s: 'Alex', t: 'L–I–M–A.' }, { s: 'Mia', t: 'Can you say that again, please?' }, { s: 'Alex', t: 'L–I–M–A.' },
          { s: 'Mia', t: 'L–I–M–A. Is that right?' }, { s: 'Alex', t: 'Yes, that’s right.' }, { s: 'Mia', t: 'Great. Where are you from?' }, { s: 'Alex', t: 'I’m from Angola.' },
        ],
      },
    },
    {
      slug: 'extra-cartoes-conversa', title: 'Conversation cards', stage: 'extension', required: false, slides: '41–43',
      instructions_en: 'Optional. Answer about YOUR life, one question at a time. Skip any that don’t apply.', instructions_pt: 'Opcional. Responde sobre a TUA vida, uma pergunta de cada vez. Salta as que não se aplicam.',
      content: {
        type: 'speaking_cards',
        pairNote_en: 'In class with a teacher, cards A/B, C/D and E/F are used in pairs.', pairNote_pt: 'Em aula com professor, os cartões A/B, C/D e E/F usam-se em pares.',
        cards: [
          {
            heading: 'Getting to Know You', student: 'Student A',
            questions: ['How are you today?', 'What’s your first name?', 'What’s your surname?', 'How do you spell your surname?', 'Could you say that again, please?', 'Are you at home now?', 'Where are you from?', 'Where is your mother from?'],
            models: ['I’m fine, thanks.', 'I’m Carla. / My first name is Carla.', 'My surname is ___.', 'S – O – U – S – A.', 'S – O – U – S – A.', 'Yes, I am. / No, I’m not. I’m at work.', 'I’m from ___.', 'She’s from Luanda / from Angola.'],
          },
          {
            heading: 'Getting to Know You', student: 'Student B',
            questions: ['What’s your first name?', 'How do you spell your first name?', 'Could you spell it again, please?', 'Are you at work now?', 'Where are you from?', 'Are you from Mozambique?', 'Where is your father from?', 'Is your phone from China?'],
            models: ['I’m ___.', 'C – A – R – L – A.', 'C – A – R – L – A.', 'Yes, I am. / No, I’m not. I’m at home.', 'I’m from ___.', 'Yes, I am. / No, I’m not. I’m from ___.', 'He’s from ___.', 'Yes, it is. / No, it isn’t. It’s from Korea.'],
          },
          {
            heading: 'My Family and Friends', student: 'Student C',
            questions: ['What’s your first name?', 'How do you spell your first name?', 'Could you say that again, please?', 'Are you Cape Verdean?', 'Where are you from?', 'What’s your mother’s name?', 'Is your mother Mozambican?', 'Where is your best friend from?'],
            models: ['I’m ___.', '___ – ___ – ___.', '___ – ___ – ___.', 'Yes, I am. / No, I’m not. I’m ___.', 'I’m from ___.', 'Her name’s ___.', 'Yes, she is. / No, she isn’t. She’s ___.', 'He’s / She’s from ___.'],
          },
          {
            heading: 'My Family and Friends', student: 'Student D',
            questions: ['What’s your surname?', 'How do you spell your surname?', 'Could you spell it again, please?', 'Are you Angolan?', 'What city are you from?', 'What’s your father’s name?', 'Is your father from Angola?', 'Is your best friend from your city?'],
            models: ['My surname is ___.', '___ – ___ – ___.', '___ – ___ – ___.', 'Yes, I am. / No, I’m not. I’m ___.', 'I’m from Luanda / ___.', 'His name’s ___.', 'Yes, he is. / No, he isn’t. He’s from ___.', 'Yes, he / she is. / No, he / she isn’t.'],
          },
          {
            heading: 'Home, Work and Everyday Life', student: 'Student E',
            questions: ['What’s your full name?', 'How do you spell your surname?', 'Can you say that again, please?', 'Are you at home now?', 'Are you a student?', 'Where are you from?', 'Are you Portuguese?', 'Is your car from China?'],
            models: ['My name’s ___ ___.', '___ – ___ – ___.', '___ – ___ – ___.', 'Yes, I am. / No, I’m not. I’m at work.', 'Yes, I am. / No, I’m not.', 'I’m from ___.', 'Yes, I am. / No, I’m not. I’m ___.', 'Yes, it is. / No, it isn’t. It’s from ___.'],
          },
          {
            heading: 'Home, Work and Everyday Life', student: 'Student F',
            questions: ['What’s your surname?', 'Could you spell your surname, please?', 'Could you spell it again, please?', 'Are you at home or at work?', 'Where are you from?', 'Are you Brazilian?', 'Where is your English teacher from?', 'Where is your phone from?'],
            models: ['My surname is ___.', '___ – ___ – ___.', '___ – ___ – ___.', 'I’m at home. / I’m at work.', 'I’m from ___.', 'Yes, I am. / No, I’m not. I’m ___.', 'He’s / She’s from ___.', 'It’s from ___.'],
          },
        ],
      },
    },
    {
      slug: 'extra-bonus', title: 'Bonus · Where is it from?', stage: 'extension', required: false, slides: '44–45 (ocultos)',
      instructions_en: 'Optional. Two bonus questions.', instructions_pt: 'Opcional. Duas perguntas-bónus.',
      content: {
        type: 'choice',
        items: [
          { id: 'portugal', prompt: 'What country is it?', image: 'L02/flag_portugal', options: ['Portugal', 'Brazil', 'Angola'], answer: 'Portugal', explain: 'It’s Portugal. I’m from Portugal. / She’s from Portugal.' },
          { id: 'car', prompt: 'Where is it from? (the car)', image: 'SC01/car', options: ['It’s from China.', 'It’s from Japan.', 'He’s from China.'], answer: 'It’s from China.', explain: 'BYD is a Chinese car brand.', explain_pt: 'A BYD é uma marca de automóveis chinesa.' },
        ],
      },
    },
  ],
  slideMap: [
    { slide: '27', target: 'Secção «Extensão opcional» (liberta depois do desafio final), com ligação directa para terminar.' },
    { slide: '46–47', target: 'Ecrã de conclusão («Thank You For Coming», contactos e WhatsApp Portugal).' },
    { slide: '48–54', target: 'Cartões privados de convidado (actividades «Spell your surname», «Register a guest», extras 1, 2 e 5); ficheiros em storage privado SC01/cards.' },
    { slide: '55–59', target: 'Painel «Transcrição» das actividades com áudio (oculto na primeira escuta).' },
    { slide: '60–61', target: 'Guiões dos diálogos-modelo: falas das actividades «Spell your surname» e «Model dialogue 1–3».' },
  ],
};
