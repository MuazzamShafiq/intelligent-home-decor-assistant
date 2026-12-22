import type { SupabaseClient } from '@supabase/supabase-js';
import type { PinComment, Project } from '@decor/scene';

/**
 * Backend calls. Each app creates its own Supabase client (the phone keeps
 * the session in AsyncStorage, the browser in localStorage) and passes it in.
 * See supabase/migrations for the tables, policies and share functions.
 */
export type Db = SupabaseClient;

/** [Authentication] Reuse the phone's Supabase session or sign in anonymously to obtain an owner identity. */
export async function ensureSession(db: Db): Promise<void> {
  const { data } = await db.auth.getSession();
  if (data.session) return;
  const { error } = await db.auth.signInAnonymously();
  if (error) throw error;
}

/**
 * [Cloud sync] Omit the local cloud reference from the design JSON because the database already stores those
 * fields.
 */
function payload(p: Project) {
  const { cloud: _cloud, ...rest } = p;
  return rest;
}

/**
 * [Cloud sync] Update the linked owner row or insert a new one if it no longer exists. Return the current
 * sharing metadata.
 */
export async function pushProject(db: Db, p: Project): Promise<NonNullable<Project['cloud']>> {
  await ensureSession(db);
  if (p.cloud) {
    const { data, error } = await db
      .from('projects')
      .update({ name: p.name, data: payload(p), updated_at: new Date().toISOString() })
      .eq('id', p.cloud.id)
      .select('id, share_token, share_enabled')
      .maybeSingle();
    if (error) throw error;
    if (data) return { id: data.id, shareToken: data.share_token, shareEnabled: data.share_enabled };
    // The row is gone (deleted elsewhere): upload it again below.
  }
  const { data, error } = await db
    .from('projects')
    .insert({ name: p.name, data: payload(p) })
    .select('id, share_token, share_enabled')
    .single();
  if (error) throw error;
  return { id: data.id, shareToken: data.share_token, shareEnabled: data.share_enabled };
}

/**
 * [Revoke access] Toggle access and read back the token because the database rotates it when sharing is
 * disabled.
 */
export async function setShareEnabled(db: Db, cloudId: string, enabled: boolean): Promise<string> {
  await ensureSession(db);
  const { data, error } = await db.from('projects').update({ share_enabled: enabled }).eq('id', cloudId).select('share_token').single();
  if (error) throw error;
  return data.share_token;
}

/** [Projects] Delete the owner's project row. The database cascades this deletion to the project's comments. */
export async function deleteCloudProject(db: Db, cloudId: string): Promise<void> {
  await ensureSession(db);
  const { error } = await db.from('projects').delete().eq('id', cloudId).select('id').single();
  if (error) throw error;
}

interface CommentRow {
  id: string;
  author: string;
  body: string;
  point: PinComment['point'];
  item_id: string | null;
  created_at: string;
}

// [Pinned comments] Map database column names and timestamps into the PinComment format used by both
// interfaces.
const toComment = (r: CommentRow): PinComment => ({
  id: r.id,
  author: r.author,
  text: r.body,
  point: r.point,
  itemId: r.item_id,
  createdAt: Date.parse(r.created_at),
});

/** [Pinned comments] Read the designer's comments by project ID under the owner's session, oldest first. */
export async function listComments(db: Db, cloudId: string): Promise<PinComment[]> {
  await ensureSession(db);
  const { data, error } = await db
    .from('comments')
    .select('id, author, body, point, item_id, created_at')
    .eq('project_id', cloudId)
    .order('created_at');
  if (error) throw error;
  return (data as CommentRow[]).map(toComment);
}

// ---------- Clients, through a share token (no account) ----------

// [Share links] Fetch a design by token through get_shared_project. A missing or disabled link returns no
// project.
export async function getSharedProject(db: Db, token: string): Promise<Project | null> {
  const { data, error } = await db.rpc('get_shared_project', { p_token: token });
  if (error) throw error;
  const row = (data as { name: string; data: Project }[])[0];
  return row ? { ...row.data, name: row.name } : null;
}

// [Pinned comments] Request comments through list_shared_comments so the database checks sharing before
// returning any rows.
export async function listSharedComments(db: Db, token: string): Promise<PinComment[]> {
  const { data, error } = await db.rpc('list_shared_comments', { p_token: token });
  if (error) throw error;
  return (data as CommentRow[]).map(toComment);
}

// [Pinned comments] Submit the author, text, world point and optional item ID to add_shared_comment with the
// visitor's token.
export async function addSharedComment(db: Db, token: string, c: Omit<PinComment, 'id' | 'createdAt'>): Promise<PinComment> {
  const { data, error } = await db.rpc('add_shared_comment', {
    p_token: token,
    p_author: c.author,
    p_body: c.text,
    p_point: c.point,
    p_item_id: c.itemId,
  });
  if (error) throw error;
  return { ...c, id: data as string, createdAt: Date.now() };
}
