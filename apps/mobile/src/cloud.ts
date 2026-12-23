import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { currentViewer, PRODUCTION_VIEWER } from '@decor/scene';
import type { Db } from '@decor/cloud';

/**
 * Share connects through the viewer when the APK has no embedded configuration.
 * Set in apps/mobile/.env (see .env.example):
 *   EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

// [Authentication] Persist the Supabase session in AsyncStorage so the phone can return as the same project
// owner.
function client(url?: string, key?: string): Db | null {
  return url && key
    ? createClient(url, key, {
        auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
      })
    : null;
}
export let db = client(url, key);

/** Where apps/web is deployed. */
export let WEB_URL = currentViewer(process.env.EXPO_PUBLIC_WEB_URL ?? PRODUCTION_VIEWER);
const storageKey = 'decor.viewer.v1';
type Viewer = { site: string; cloud?: { url: string; key: string } };
let activeUrl = url;
function applyViewer(viewer: Viewer) {
  activeUrl = viewer.cloud?.url ?? url;
  // [Share links] Upgrade saved official addresses without replacing the owner's session or room tokens.
  WEB_URL = currentViewer(viewer.site);
  db = viewer.cloud ? client(viewer.cloud.url, viewer.cloud.key) : client(url, key);
}
// [Local storage] Restore the paired website and its optional cloud client on startup.
export async function loadViewer() {
  const raw = await AsyncStorage.getItem(storageKey);
  if (raw) applyViewer(JSON.parse(raw));
}
// [Cloud sync] Read the website's public settings from /api/config and prevent switching backends while linked
// rooms exist.
export async function pairViewer(input: string, linked: boolean) {
  const parsed = new URL(input.trim());
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw Error('Use an HTTPS viewer address');
  const site = currentViewer(parsed.origin);
  const res = await fetch(site + '/api/config');
  if (!res.ok) throw Error('Viewer unavailable');
  const data = await res.json();
  if (data.viewer !== 1 || (data.cloud && (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(data.cloud.url) || typeof data.cloud.key !== 'string'))) throw Error('Invalid viewer');
  if (linked && (site !== WEB_URL || (data.cloud?.url ?? url) !== activeUrl)) throw Error('Keep the current viewer while shared rooms exist.');
  const viewer = { site, cloud: data.cloud };
  applyViewer(viewer);
  await AsyncStorage.setItem(storageKey, JSON.stringify(viewer));
}

// [Cloud sync] Pair on the first upload if the installation lacks a configured client.
/** Fresh APKs have no .env. Resolve the public client on demand, before uploading. */
export async function sharingClient(): Promise<Db> {
  if (!db) await pairViewer(WEB_URL, false);
  if (!db) throw Error('This viewer does not support shared comments.');
  return db;
}
