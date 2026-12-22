import AsyncStorage from '@react-native-async-storage/async-storage';
import { emptyPreferences, type Lang, type Preferences, type Project } from '@decor/scene';

/**
 * Everything stays on the phone (proposal §7: scans stay on the device
 * unless the user shares them). Only room shape and furniture are stored,
 * never camera images.
 */
const PROJECTS = 'decor.projects.v1';
const PREFS = 'decor.prefs.v1';
const LANG = 'decor.lang.v1';

// [Local storage] Read the project list from AsyncStorage. A first launch starts with no saved rooms.
export async function loadProjects(): Promise<Project[]> {
  const raw = await AsyncStorage.getItem(PROJECTS);
  return raw ? (JSON.parse(raw) as Project[]) : [];
}

// [Local storage] Serialize the full list after App's autosave delay. Cloud upload is a separate share action.
export async function saveProjects(projects: Project[]): Promise<void> {
  await AsyncStorage.setItem(PROJECTS, JSON.stringify(projects));
}

// [Personalization] Merge saved choices over defaults so an older installation can pick up new settings.
export async function loadPrefs(): Promise<Preferences> {
  const raw = await AsyncStorage.getItem(PREFS);
  return raw ? { ...emptyPreferences(), ...(JSON.parse(raw) as Preferences) } : emptyPreferences();
}

export async function savePrefs(p: Preferences): Promise<void> {
  await AsyncStorage.setItem(PREFS, JSON.stringify(p));
}

// [English and Urdu] Default to English until the user saves a language choice.
export async function loadLang(): Promise<Lang> {
  return ((await AsyncStorage.getItem(LANG)) as Lang | null) ?? 'en';
}

export async function saveLang(l: Lang): Promise<void> {
  await AsyncStorage.setItem(LANG, l);
}
