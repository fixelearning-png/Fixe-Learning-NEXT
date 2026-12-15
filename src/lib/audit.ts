import { q } from './db';

export async function audit(actorId: string | null, action: string, objectType: string, objectId: string | null, details: Record<string, unknown> = {}) {
  await q('INSERT INTO audit_log(actor_id, action, object_type, object_id, details) VALUES ($1,$2,$3,$4,$5)', [actorId, action, objectType, objectId, details]);
}
export async function securityEvent(userId: string | null, email: string | null, event: string, ip: string | null) {
  await q('INSERT INTO security_events(user_id, email, event, ip) VALUES ($1,$2,$3,$4)', [userId, email, event, ip]);
}
export async function learningEvent(userId: string, event: string, objectType: string, objectId: string, data: Record<string, unknown> = {}) {
  await q('INSERT INTO learning_events(user_id, event, object_type, object_id, data) VALUES ($1,$2,$3,$4,$5)', [userId, event, objectType, objectId, data]);
}
