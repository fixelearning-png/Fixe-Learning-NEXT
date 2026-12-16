// Fotografias das personagens (para a fotografia pequena ao lado do balão de quem fala).
const PEOPLE: Record<string, string> = {
  alex: 'L01/alex', mia: 'L01/mia', nia: 'L01/nia', beatriz: 'L01/beatriz', mateus: 'L01/mateus',
  'teacher carlos': 'L01/teacher_carlos', carlos: 'L01/teacher_carlos', teacher: 'L01/teacher_carlos',
};
export const avatarFor = (speaker?: string) => PEOPLE[(speaker ?? '').toLowerCase().trim()];
export const AVATAR_REFS = [...new Set(Object.values(PEOPLE))].map((k) => `img:${k}`);
