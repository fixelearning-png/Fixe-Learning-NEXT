// Fotografias das personagens (para a fotografia pequena ao lado do balão de quem fala).
const PEOPLE: Record<string, string> = {
  alex: 'L01/alex', mia: 'L01/mia', nia: 'L01/nia', beatriz: 'L01/beatriz', mateus: 'L01/mateus',
  'teacher carlos': 'L01/teacher_carlos', carlos: 'L01/teacher_carlos', teacher: 'L01/teacher_carlos',
};
export const avatarFor = (speaker?: string) => PEOPLE[(speaker ?? '').toLowerCase().trim()];
export const AVATAR_REFS = [...new Set(Object.values(PEOPLE))].map((k) => `img:${k}`);

/** O que o cartão Fixe Learning diz quando o aluno toca nele (antes de a conversa aparecer). */
export const CARD_INFO: Record<string, string> = {
  'L01/card_mia': 'Name: Mia. Class: Two.',
  'L01/card_alex': 'Name: Alex. Class: Two.',
  'L01/card_role_mateus': 'Name: Mateus. Class: Two.',
  'L01/card_nia': 'Name: Nia. Class: Two.',
  'L01/card_beatriz': 'Name: Beatriz. Class: One.',
  'L01/card_nia_reception': 'Name: Nia. Job: Receptionist.',
  'L01/card_secret_sara': 'Secret name: Sara.',
};
