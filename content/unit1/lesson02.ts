import type { LessonSeed } from '../../src/lib/content-types';

const flag = (c: string) => `L02/flag_${c}`;

// Fonte: Final_Lesson_02/01_Slides/L02_Slides.pptx — aprovado a 30/11/2026 (56 diapositivos: 39 + 17 ocultos).
export const lesson02: LessonSeed = {
  slug: 'aula-2',
  code: 'L02',
  title: 'Where Are You From?',
  kind: 'lesson',
  summary_en: 'Countries and nationalities, “Where are you from?” and he / she / it, with negatives and questions.', summary_pt: 'Países e nacionalidades, «Where are you from?» e he / she / it, com negativas e perguntas.',
  objectives: ['I can talk about where I’m from.', 'I can ask where a person is from.', 'I can say where a person is from.', 'I can ask and answer about a thing.'],
  source_ref: 'L02_Slides.pptx · aprovado 30/11/2026',
  status: 'review',
  review_note: 'Materiais finais aprovados reconciliados. Pendente: legendas do vídeo «Where Are You From?» e da Countries Song. Marcas das falas detectadas automaticamente; confirmar de ouvido.',
  activities: [
    {
      slug: 'objectivos', title: 'Where Are You From?', stage: 'objectives', slides: '1',
      instructions_en: 'Read the goals. Alex and Mia walk into Classroom Two.', instructions_pt: 'Lê os objectivos. O Alex e a Mia entram na Classroom Two.',
      content: {
        type: 'intro', image: 'L02/cover', heading: 'Where Are You From?',
        text_en: 'Last lesson you learnt “I am / you are”. Now talk about countries and nationalities with he, she and it.', text_pt: 'Na aula anterior aprendeste «I am / you are». Agora fala de países e nacionalidades com he, she e it.',
        objectives_en: ['I can talk about where I’m from.', 'I can ask where a person is from.', 'I can say where a person is from.', 'I can ask and answer about a thing.'],
      },
    },
    {
      slug: 'classroom-two', title: 'Classroom Two', stage: 'context', slides: '2 (transcrição 49)',
      instructions_en: 'Look and listen. Answer the question, then read and repeat.', instructions_pt: 'Observa e ouve. Responde à pergunta e depois lê e repete.',
      content: {
        type: 'dialogue', audio: 'L02_A02A', image: 'L02/classroom_two', roleplay: false,
        check: { id: 'last', prompt: 'What is Teacher Carlos’s last question?', options: ['What’s your name?', 'Where are you from?', 'Are you in Class Two?'], answer: 'Where are you from?' },
      },
    },
    {
      slug: 'hello-again', title: 'Hello again', stage: 'practice', slides: '3',
      instructions_en: 'Review “I am / you are”. Answer Teacher Carlos.', instructions_pt: 'Revisão de «I am / you are». Responde ao Teacher Carlos.',
      content: {
        type: 'speak', image: 'L02/alex_mia_scene',
        steps: [
          { speaker: 'Teacher Carlos', prompt: 'Good morning! Come in, please. What’s your name?', audio: 'L02_A02A', cue: 0, model: 'Hi! I’m ____. Nice to meet you!', you: 'I’m ___.' },
          { speaker: 'Teacher Carlos', prompt: 'Nice to meet you. I’m Carlos. Where are you from?', audio: 'L02_A02A', cue: 3, model: 'Where are you from? — é a pergunta de hoje. Vê o vídeo para descobrir a resposta.' },
        ],
      },
    },
    {
      slug: 'video-onde', title: 'Where are they?', stage: 'comprehension', slides: '4',
      instructions_en: 'Watch the video. Where are they?', instructions_pt: 'Vê o vídeo. Onde estão?',
      content: {
        type: 'video', video: 'L02_Where_Are_You_From', task_en: 'First viewing: the place.', task_pt: 'Primeira visualização: o lugar.',
        questions: [{ id: 'place', prompt: 'Where are they?', options: ['reception', 'classroom'], answer: 'classroom', explain: 'Classroom Two — the board says “Where are you from?”.', explain_pt: 'Classroom Two — o quadro diz «Where are you from?».' }],
        captionsNote_en: 'Captions for this video are not available yet. The task uses only the pictures.', captionsNote_pt: 'As legendas deste vídeo ainda não estão disponíveis. A tarefa usa só a imagem.',
      },
    },
    {
      slug: 'video-paises', title: 'Countries in the video', stage: 'comprehension', slides: '5',
      instructions_en: 'Watch again. Choose ALL the countries in the video.', instructions_pt: 'Vê outra vez. Escolhe TODOS os países do vídeo.',
      content: {
        type: 'video', video: 'L02_Where_Are_You_From', task_en: 'Second viewing: the countries.', task_pt: 'Segunda visualização: os países.',
        questions: [{ id: 'countries', prompt: 'Tick the countries you see.', options: ['Angola', 'Portugal', 'China', 'Mexico'], answer: ['Angola', 'Portugal', 'China'], multi: true, explain: 'Angola 0:08 · Portugal 0:21 · China 0:43. Mexico is not in the video.', explain_pt: 'Angola 0:08 · Portugal 0:21 · China 0:43. O México não aparece.' }],
      },
    },
    {
      slug: 'paises', title: 'Countries and nationalities', stage: 'model', slides: '6–10',
      instructions_en: 'Say the country, flip the card and say the nationality.', instructions_pt: 'Diz o país, vira o cartão e diz a nacionalidade.',
      content: {
        type: 'flashcards', audio: 'L02_A02C',
        cards: [
          { image: 'L02/city_angola', flag: flag('angola'), front: 'Angola', back: 'Angolan', cue: 0, label: 'Luanda' },
          { image: 'L02/city_portugal', flag: flag('portugal'), front: 'Portugal', back: 'Portuguese', cue: 1, label: 'Lisboa' },
          { image: 'L02/city_mozambique', flag: flag('mozambique'), front: 'Mozambique', back: 'Mozambican', cue: 2, label: 'Maputo' },
          { image: 'L02/city_cape_verde', flag: flag('cape_verde'), front: 'Cape Verde', back: 'Cape Verdean', cue: 3, label: 'Mindelo' },
          { image: 'L02/city_brazil', flag: flag('brazil'), front: 'Brazil', back: 'Brazilian', cue: 4, label: 'Rio de Janeiro' },
        ],
      },
    },
    {
      slug: 'associar-imagens', title: 'Picture match', stage: 'practice', slides: '11 (transcrição 50)',
      instructions_en: 'Which country is it? Choose the country and the nationality.', instructions_pt: 'Que país é? Escolhe o país e a nacionalidade.',
      content: {
        type: 'choice', audio: 'L02_A02C', transcriptAfter: true,
        items: [
          { id: '1', prompt: 'Number 1', image: 'L02/city_brazil', options: ['Brazil · Brazilian', 'Angola · Angolan', 'Portugal · Portuguese'], answer: 'Brazil · Brazilian' },
          { id: '2', prompt: 'Number 2', image: 'L02/city_angola', options: ['Mozambique · Mozambican', 'Angola · Angolan', 'Cape Verde · Cape Verdean'], answer: 'Angola · Angolan' },
          { id: '3', prompt: 'Number 3', image: 'L02/city_cape_verde', options: ['Cape Verde · Cape Verdean', 'Brazil · Brazilian', 'Portugal · Portuguese'], answer: 'Cape Verde · Cape Verdean' },
          { id: '4', prompt: 'Number 4', image: 'L02/city_portugal', options: ['Angola · Angolan', 'Portugal · Portuguese', 'Mozambique · Mozambican'], answer: 'Portugal · Portuguese' },
          { id: '5', prompt: 'Number 5', image: 'L02/city_mozambique', options: ['Cape Verde · Cape Verdean', 'Brazil · Brazilian', 'Mozambique · Mozambican'], answer: 'Mozambique · Mozambican' },
        ],
      },
    },
    {
      slug: 'pronuncia', title: 'Pronunciation', stage: 'model', slides: '12 (transcrição 51)',
      instructions_en: 'Listen and repeat each word in the pause.', instructions_pt: 'Ouve e repete cada palavra na pausa.',
      content: {
        type: 'listen_repeat', audio: 'L02_A02D_Words',
        words: [{ label: 'Angola', cue: 0 }, { label: 'Portuguese', cue: 1 }, { label: 'Brazil', cue: 2 }],
        tip_en: 'Which part of each word is strong? Find out in the next activity.', tip_pt: 'Qual é a parte forte de cada palavra? Descobre na actividade seguinte.',
      },
    },
    {
      slug: 'silaba-tonica', title: 'Strong syllable', stage: 'practice', slides: '13',
      instructions_en: 'Listen again and choose the strong syllable.', instructions_pt: 'Ouve outra vez e escolhe a sílaba forte.',
      content: {
        type: 'choice', audio: 'L02_A02D_Words',
        items: [
          { id: 'angola', prompt: 'Angola', audio: 'L02_A02D_Words', cue: 0, options: ['AN·go·la', 'An·GO·la', 'An·go·LA'], answer: 'An·GO·la' },
          { id: 'portuguese', prompt: 'Portuguese', audio: 'L02_A02D_Words', cue: 1, options: ['POR·tu·guese', 'Por·TU·guese', 'Por·tu·GUESE'], answer: 'Por·tu·GUESE' },
          { id: 'brazil', prompt: 'Brazil', audio: 'L02_A02D_Words', cue: 2, options: ['BRA·zil', 'Bra·ZIL'], answer: 'Bra·ZIL' },
        ],
      },
    },
    {
      slug: 'alex-mia', title: 'Alex and Mia', stage: 'practice', slides: '14 (transcrição 52)',
      instructions_en: 'Listen to Alex and Mia, then role-play both parts.', instructions_pt: 'Ouve o Alex e a Mia e depois faz o role-play nos dois papéis.',
      content: { type: 'dialogue', audio: 'L02_A02D_Dialogue', image: 'L02/alex_mia_crop', roleplay: true, roles: ['Mia', 'Alex'] },
    },
    {
      slug: 'pais-nacionalidade', title: 'Country or nationality?', stage: 'practice', slides: '15',
      instructions_en: 'Choose the correct word: from + country · I’m / She’s + nationality.', instructions_pt: 'Escolhe a palavra certa: from + país · I’m / She’s + nacionalidade.',
      content: {
        type: 'gapfill',
        items: [
          { id: '1', before: 'I’m from', after: '.', answer: ['Angola'], options: ['Angola', 'Angolan'] },
          { id: '2', before: 'Mia is', after: '.', answer: ['Portuguese'], options: ['Portugal', 'Portuguese'] },
          { id: '3', before: '', after: 'you Brazilian?', answer: ['Are'], options: ['Is', 'Are'] },
          { id: '4', before: 'Yes,', after: '.', answer: ['I am'], options: ['I am', 'I’m'] },
        ],
        note: 'from + country · I’m / She’s + nationality',
      },
    },
    {
      slug: 'adivinha', title: 'Are you Portuguese?', stage: 'practice', slides: '16',
      instructions_en: 'Mia has a secret nationality. Ask “Are you …?” and find it.', instructions_pt: 'A Mia tem uma nacionalidade secreta. Pergunta «Are you …?» e descobre-a.',
      content: {
        type: 'guess', character: 'Mia', image: 'L02/portrait_mia', question_en: 'Ask the question out loud before you tap: “Are you Angolan?”', question_pt: 'Faz a pergunta em voz alta antes de tocar: «Are you Angolan?»', secret: 'Portuguese',
        options: [
          { label: 'Angolan', image: flag('angola'), nationality: 'Angolan', country: 'Angola' },
          { label: 'Portuguese', image: flag('portugal'), nationality: 'Portuguese', country: 'Portugal' },
          { label: 'Mozambican', image: flag('mozambique'), nationality: 'Mozambican', country: 'Mozambique' },
          { label: 'Cape Verdean', image: flag('cape_verde'), nationality: 'Cape Verdean', country: 'Cape Verde' },
          { label: 'Brazilian', image: flag('brazil'), nationality: 'Brazilian', country: 'Brazil' },
        ],
      },
    },
    {
      slug: 'he-she-it', title: 'He, she, it', stage: 'model', slides: '17',
      instructions_en: 'Look at the verb: I → am · you → are · he / she / it → is.', instructions_pt: 'Repara no verbo: I → am · you → are · he / she / it → is.',
      content: {
        type: 'grammar',
        panels: [
          { title: 'I / you', rows: ['I am from Angola.', 'You are from Portugal.'] },
          { title: 'he', rows: ['Alex is from Angola. → He’s from Angola.'], note: 'he = a man / boy' },
          { title: 'she', rows: ['Mia is from Portugal. → She’s from Portugal.'], note: 'she = a woman / girl' },
          { title: 'it', rows: ['The car is from China. → It’s from China.'], note: 'it = a thing (a car, a flag)' },
          { title: 'Questions', rows: ['Where are you from?', 'Where is she from?'] },
        ],
      },
    },
    {
      slug: 'he-she-it-pratica', title: 'He, she or it?', stage: 'practice', slides: '18',
      instructions_en: 'Look at the picture and choose the missing word.', instructions_pt: 'Olha para a imagem e escolhe a palavra que falta.',
      content: {
        type: 'gapfill',
        items: [
          { id: '1', image: 'L02/frame_man_mozambique', before: '', after: 'is from Mozambique.', answer: ['He'], options: ['He', 'She', 'It'] },
          { id: '2', image: 'L02/frame_woman_brazil', before: '', after: 'is from Brazil.', answer: ['She'], options: ['He', 'She', 'It'] },
          { id: '3', image: 'L02/car', before: '', after: 'is from China.', answer: ['It'], options: ['He', 'She', 'It'] },
          { id: '4', image: flag('portugal'), before: 'The flag', after: 'from Portugal.', answer: ['is'], options: ['am', 'is', 'are'] },
          { id: '5', image: 'L02/frame_mia', speaker: 'Mia', before: '“I', after: 'from Portugal.”', answer: ['am'], options: ['am', 'is', 'are'] },
          { id: '6', image: 'L02/frame_alex', speaker: 'Alex', before: '“Where', after: 'you from?”', answer: ['are'], options: ['am', 'is', 'are'] },
        ],
      },
    },
    {
      slug: 'fotos', title: 'Photo practice', stage: 'practice', slides: '19–22',
      instructions_en: 'The flag is the clue. Ask, answer with the country and nationality, then check.', instructions_pt: 'A bandeira é a pista. Pergunta, responde com o país e a nacionalidade e depois confirma.',
      content: {
        type: 'reveal', steps: [
          { image: 'L02/frame_alex', question: 'Where is he from?', answer: 'He’s from Angola. He’s Angolan.' },
          { image: 'L02/frame_mia', question: 'Where is she from?', answer: 'She’s from Portugal. She’s Portuguese.' },
          { image: 'L02/car', question: 'Where is it from?', answer: 'It’s from China. It’s Chinese.', model: 'A marca do carro (BYD) é chinesa.' },
          { image: flag('portugal'), question: 'Where is it from?', answer: 'It’s from Portugal. It’s Portuguese.', model: 'This is the flag.' },
        ],
      },
    },
    {
      slug: 'negativa-perguntas', title: 'Negative and questions', stage: 'model', slides: '23',
      instructions_en: 'Study the table. Questions start with the verb. Short answer: “Yes, he is.”', instructions_pt: 'Estuda a tabela. As perguntas começam pelo verbo. Resposta curta: «Yes, he is.»',
      content: {
        type: 'grammar',
        table: {
          head: ['', 'Positive', 'Negative', 'Question', 'Short answers'],
          rows: [
            ['I', 'I’m', 'I’m not', 'Am I …?', 'Yes, I am. / No, I’m not.'],
            ['you', 'You’re', 'You aren’t', 'Are you …?', 'Yes, I am. / No, I’m not.'],
            ['he / she / it', 'He’s', 'He isn’t', 'Is he …?', 'Yes, he is. / No, he isn’t.'],
          ],
        },
        example: [{ s: 'Teacher Carlos', t: 'Is Alex from Brazil?' }, { s: 'Mia', t: 'No, he isn’t. He’s from Angola.' }],
      },
    },
    {
      slug: 'negativas', title: 'Isn’t, aren’t, ’m not', stage: 'practice', slides: '24',
      instructions_en: 'Complete the negative sentences.', instructions_pt: 'Completa as frases negativas.',
      content: {
        type: 'gapfill', bank: ['isn’t', '’m not', 'aren’t'],
        items: [
          { id: '1', image: 'L02/frame_alex', before: 'Alex', after: 'from Brazil. He’s from Angola.', answer: ['isn’t', 'is not'] },
          { id: '2', image: 'L02/frame_mia', before: 'Mia', after: 'from Angola. She’s from Portugal.', answer: ['isn’t', 'is not'] },
          { id: '3', image: 'L02/car', before: 'The car', after: 'from Japan. It’s from China.', answer: ['isn’t', 'is not'] },
          { id: '4', image: 'L02/frame_mia', speaker: 'Mia', before: '“I', after: 'from Brazil.”', answer: ['’m not', 'm not', 'am not'] },
          { id: '5', image: 'L02/frame_alex', speaker: 'Alex', before: '“You', after: 'from Angola, Mia.”', answer: ['aren’t', 'are not'] },
        ],
      },
    },
    {
      slug: 'sim-ou-nao', title: 'Yes or no?', stage: 'practice', slides: '25',
      instructions_en: 'Choose the correct short answer.', instructions_pt: 'Escolhe a resposta curta correcta.',
      content: {
        type: 'choice',
        items: [
          { id: '1', prompt: 'Is Alex from Angola?', image: 'L02/frame_alex', options: ['Yes, he is.', 'Yes, he’s.', 'No, he isn’t.'], answer: 'Yes, he is.' },
          { id: '2', prompt: 'Is Mia from Brazil?', image: 'L02/frame_mia', options: ['Yes, she is.', 'No, she isn’t.', 'No, it isn’t.'], answer: 'No, she isn’t.' },
          { id: '3', prompt: 'Is the car from Japan?', image: 'L02/car', options: ['Yes, it is.', 'No, it isn’t.', 'No, he isn’t.'], answer: 'No, it isn’t.' },
          { id: '4', prompt: 'Is the flag from Portugal?', image: flag('portugal'), options: ['Yes, it is.', 'Yes, it’s.', 'No, it isn’t.'], answer: 'Yes, it is.', explain: '“Yes, it’s.” is wrong: positive short answers don’t use contractions.', explain_pt: '«Yes, it’s.» está errado: a resposta curta positiva não usa contracção.' },
        ],
      },
    },
    {
      slug: 'quatro-pessoas', title: 'Four people', stage: 'comprehension', slides: '26 (transcrição 53)',
      instructions_en: 'Listen twice. Where is each person from?', instructions_pt: 'Ouve duas vezes. De onde é cada pessoa?',
      content: {
        type: 'choice', audio: 'L02_A02F', transcriptAfter: true,
        items: [
          { id: 'joana', prompt: '1 · Joana', options: ['Mozambique', 'Brazil', 'Cape Verde', 'Portugal'], answer: 'Mozambique' },
          { id: 'paulo', prompt: '2 · Paulo', options: ['Mozambique', 'Brazil', 'Cape Verde', 'Portugal'], answer: 'Brazil' },
          { id: 'sara', prompt: '3 · Sara', options: ['Mozambique', 'Brazil', 'Cape Verde', 'Portugal'], answer: 'Cape Verde' },
          { id: 'daniel', prompt: '4 · Daniel', options: ['Mozambique', 'Brazil', 'Cape Verde', 'Portugal'], answer: 'Portugal' },
        ],
      },
    },
    {
      slug: 'he-or-she', title: 'He or she?', stage: 'practice', slides: '27',
      instructions_en: 'Listen, answer out loud, then choose.', instructions_pt: 'Ouve, responde em voz alta e depois escolhe.',
      content: {
        type: 'choice', audio: 'L02_A02F_a',
        items: [
          { id: 'joana', prompt: 'Joana — Where is she from?', audio: 'L02_A02F_a', cue: 0, options: ['She’s from Mozambique.', 'He’s from Mozambique.', 'She’s from Brazil.'], answer: 'She’s from Mozambique.' },
          { id: 'paulo', prompt: 'Paulo — Where is he from?', audio: 'L02_A02F_a', cue: 2, options: ['She’s from Brazil.', 'He’s from Brazil.', 'He’s from Portugal.'], answer: 'He’s from Brazil.' },
          { id: 'sara', prompt: 'Sara — Where is she from?', audio: 'L02_A02F_a', cue: 4, options: ['She’s from Cape Verde.', 'It’s from Cape Verde.', 'She’s from Mozambique.'], answer: 'She’s from Cape Verde.' },
          { id: 'daniel', prompt: 'Daniel — Where is he from?', audio: 'L02_A02F_a', cue: 6, options: ['He’s from Brazil.', 'She’s from Portugal.', 'He’s from Portugal.'], answer: 'He’s from Portugal.' },
        ],
      },
    },
    {
      slug: 'encontra-par', title: 'Find your match', stage: 'practice', slides: '28–29',
      instructions_en: 'Your private card: Ana · Angola. Answer, then introduce your partner.', instructions_pt: 'O teu cartão privado: Ana · Angola. Responde e depois apresenta o teu par.',
      content: {
        type: 'speak', image: 'L02/group', card: { title: 'Private card', lines: ['Ana', 'Angola'] },
        steps: [
          { speaker: 'Samuel', prompt: 'Hi! Where are you from?', model: 'I’m from Angola. And you?' },
          { speaker: 'Samuel', prompt: 'I’m from Angola, too!', model: 'Nice to meet you!' },
          { speaker: 'Report', prompt: 'Tell the class: where is Samuel from?', prompt_pt: 'Diz à turma: de onde é o Samuel?', model: 'Samuel is from Angola. → He’s from Angola.' },
        ],
      },
    },
    {
      slug: 'dois-perfis', title: 'Two profiles', stage: 'comprehension', slides: '30',
      instructions_en: 'Read Alex and Mia’s profiles and answer.', instructions_pt: 'Lê os perfis do Alex e da Mia e responde.',
      content: {
        type: 'choice',
        passage: [
          { image: 'L02/portrait_alex', lines: ['Hi! I’m Alex.', 'I’m from Angola.', 'I’m Angolan.'] },
          { image: 'L02/portrait_mia', lines: ['Hi! I’m Mia.', 'I’m from Portugal.', 'I’m Portuguese.'] },
        ],
        items: [
          { id: 'alex', prompt: '1 Where is Alex from?', options: ['He’s from Angola.', 'She’s from Angola.', 'He’s from Portugal.'], answer: 'He’s from Angola.' },
          { id: 'mia', prompt: '2 Is Mia Portuguese?', options: ['Yes, she is.', 'Yes, she’s.', 'No, she isn’t.'], answer: 'Yes, she is.' },
        ],
      },
    },
    {
      slug: 'novos-colegas', title: 'Meet the new classmates', stage: 'practice', slides: '31–32',
      instructions_en: 'Write one sentence for each new classmate: “This is … He’s / She’s from …”.', instructions_pt: 'Escreve uma frase para cada colega novo: «This is … He’s / She’s from …».',
      content: {
        type: 'typed',
        items: [
          { id: 'beatriz', prompt: 'Card: Beatriz · Cape Verde', image: 'L02/beatriz', answer: ['This is Beatriz. She’s from Cape Verde.', 'This is Beatriz. She is from Cape Verde.', 'This is Beatriz, from Cape Verde.'], placeholder: 'This is …' },
          { id: 'mateus', prompt: 'Card: Mateus · Mozambique', answer: ['This is Mateus. He’s from Mozambique.', 'This is Mateus. He is from Mozambique.', 'This is Mateus, from Mozambique.'], placeholder: 'This is …' },
          { id: 'ana', prompt: 'Card: Ana · Brazil', answer: ['This is Ana. She’s from Brazil.', 'This is Ana. She is from Brazil.', 'This is Ana, from Brazil.'], placeholder: 'This is …' },
        ],
      },
    },
    {
      slug: 'pessoas-coisas', title: 'People and things', stage: 'practice', slides: '33',
      instructions_en: 'You are Partner A. Your partner says: “Mia is from Portugal. The car is from China.” Complete the answers.', instructions_pt: 'És o Partner A. O teu par diz: «Mia is from Portugal. The car is from China.» Completa as respostas.',
      content: {
        type: 'gapfill',
        items: [
          { id: 'alex', image: 'L02/frame_alex', before: 'Alex — Where is he from? He’s from', after: '.', answer: ['Angola'] },
          { id: 'mia', image: 'L02/frame_mia', before: 'Mia — Where is she from? She’s from', after: '.', answer: ['Portugal'] },
          { id: 'car', image: 'L02/car', before: 'the car — Where is it from? It’s from', after: '.', answer: ['China'] },
          { id: 'flag', image: flag('portugal'), before: 'the flag — Where is it from? It’s from', after: '.', answer: ['Portugal'] },
        ],
      },
    },
    {
      slug: 'meu-perfil', title: 'My profile', stage: 'practice', slides: '34–35',
      instructions_en: 'Write your profile (real or invented), then say it without reading.', instructions_pt: 'Escreve o teu perfil (real ou inventado) e depois diz sem ler.',
      content: {
        type: 'write',
        fields: [
          { label: 'Name', prefix: 'I’m', placeholder: 'your name' },
          { label: 'Country', prefix: 'I’m from', placeholder: 'country' },
          { label: 'Nationality', prefix: 'I’m', placeholder: 'nationality' },
          { label: 'One sentence about a picture', prefix: '', placeholder: 'It’s from China. / She’s from Brazil.' },
        ],
        model: ['I’m Alex. I’m from Angola. I’m Angolan.', 'It’s from China. · She’s from Brazil. · He’s from Mozambique.'],
        note_en: 'Free writing: no automatic score.', note_pt: 'Escrita livre: sem pontuação automática.',
      },
    },
    {
      slug: 'i-can', title: 'I can…', stage: 'review', slides: '36',
      instructions_en: 'Tick what you can do. Say an example of each.', instructions_pt: 'Marca o que já consegues fazer. Diz um exemplo de cada.',
      content: { type: 'checklist', image: 'L02/frame_woman_brazil', items: ['I can talk about where I’m from.', 'I can ask where a person is from.', 'I can say where a person is from.', 'I can ask and answer about a thing.'] },
    },
    // Extensão opcional
    {
      slug: 'cancao', title: 'Countries Song', stage: 'extension', required: false, slides: '38',
      instructions_en: 'Optional. Sing the chorus “Where are you from?”.', instructions_pt: 'Opcional. Canta o refrão «Where are you from?».',
      content: { type: 'video', video: 'L02_Countries_Song', task_en: 'Watch and sing. No questions.', task_pt: 'Vê e canta. Sem perguntas.', questions: [], captionsNote_en: 'Lyrics and captions are not available yet.', captionsNote_pt: 'A letra e as legendas ainda não estão disponíveis.' },
    },
    {
      slug: 'extra-x1', title: 'Extra · A New Classmate', stage: 'extension', required: false, slides: '41–42 (transcrição 54)',
      instructions_en: 'Optional. Listen to Mia and Beatriz, then role-play both parts.', instructions_pt: 'Opcional. Ouve a Mia e a Beatriz e faz o role-play nos dois papéis.',
      content: { type: 'dialogue', audio: 'L02_X1', image: 'L02/alex_mia_scene', roleplay: true, roles: ['Mia', 'Beatriz'] },
    },
    {
      slug: 'extra-x2', title: 'Extra · Same Country?', stage: 'extension', required: false, slides: '43–44 (transcrição 55)',
      instructions_en: 'Optional. Listen to Teacher Carlos and Alex, then role-play.', instructions_pt: 'Opcional. Ouve o Teacher Carlos e o Alex e faz o role-play.',
      content: { type: 'dialogue', audio: 'L02_X2', image: 'L02/classroom_scene', roleplay: true, roles: ['Teacher Carlos', 'Alex'] },
    },
    {
      slug: 'extra-x3', title: 'Extra · Meet and Introduce', stage: 'extension', required: false, slides: '45',
      instructions_en: 'Optional. New card: Rita · Portugal. Interview and introduce.', instructions_pt: 'Opcional. Cartão novo: Rita · Portugal. Entrevista e apresenta.',
      content: {
        type: 'speak', image: 'L02/group', card: { title: 'New card', lines: ['Rita', 'Portugal'] },
        steps: [
          { speaker: 'A', prompt: 'What’s your name? Where are you from?', model: 'I’m Rita. I’m from Portugal.' },
          { speaker: 'You', prompt: 'Apresenta a Rita a outra pessoa.', model: 'This is Rita. She’s from Portugal.' },
        ],
      },
    },
    {
      slug: 'extra-x4', title: 'Extra · He, she, it', stage: 'extension', required: false, slides: '46 (transcrição 56)',
      instructions_en: 'Optional. Listen to the questions, then role-play.', instructions_pt: 'Opcional. Ouve as perguntas e faz o role-play.',
      content: { type: 'dialogue', audio: 'L02_X4', image: 'L02/frame_mia', roleplay: true, roles: ['Beatriz', 'Teacher Carlos'] },
    },
    {
      slug: 'extra-mais-paises', title: 'Extra · More countries', stage: 'extension', required: false, slides: '47–48',
      instructions_en: 'Optional. Say the country and guess the nationality before you flip.', instructions_pt: 'Opcional. Diz o país e adivinha a nacionalidade antes de virar.',
      content: {
        type: 'flashcards',
        cards: [
          ['nigeria', 'Nigeria', 'Nigerian'], ['uk', 'the UK', 'British'], ['usa', 'the USA', 'American'], ['canada', 'Canada', 'Canadian'], ['china', 'China', 'Chinese'],
          ['spain', 'Spain', 'Spanish'], ['argentina', 'Argentina', 'Argentinian'], ['japan', 'Japan', 'Japanese'], ['australia', 'Australia', 'Australian'], ['south_africa', 'South Africa', 'South African'],
        ].map(([k, f, b]) => ({ image: `L02/city_${k}`, front: f, back: b })),
      },
    },
  ],
  slideMap: [
    { slide: '37', target: 'Ecrã «O que se segue?»: Extensão opcional, Countries Song ou Terminar.' },
    { slide: '39', target: 'Ecrã de conclusão da aula (contactos e WhatsApp Portugal).' },
    { slide: '40', target: 'Secção «Extensão opcional» na lista de actividades.' },
    { slide: '49–56', target: 'Painel «Transcrição» das actividades com áudio.' },
  ],
};
