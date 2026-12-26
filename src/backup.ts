import { cleanProgress, type Progress } from './progress'
import { cleanSettings, type Settings } from './settings'

export const exportText = (progress: Progress, settings: Settings) =>
  JSON.stringify({ app: 'cube-trainer', version: 1, exportedAt: new Date().toISOString(), progress, settings }, null, 2)

/** Read an exported file. Throws with a message for the user if it isn't one. */
export function importText(text: string): { progress: Progress; settings: Settings } {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error("That file isn't a Cube Trainer export. Nothing was changed.")
  }
  const data = raw as { app?: unknown; version?: unknown; progress?: unknown; settings?: unknown } | null
  if (data?.app !== 'cube-trainer' || typeof data.progress !== 'object' || data.progress === null)
    throw new Error("That file isn't a Cube Trainer export. Nothing was changed.")
  if (data.version !== 1) throw new Error('That file is from a different version of Cube Trainer. Nothing was changed.')
  return { progress: cleanProgress(data.progress), settings: cleanSettings(data.settings) }
}
