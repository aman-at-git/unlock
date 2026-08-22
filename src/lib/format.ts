/** Skill ids are engine identifiers ("sentence_order"); show people words. */
export function formatSkill(id: string): string {
  return id.replace(/_/g, ' ')
}

/**
 * Something a person can read on an error screen. SDK failures arrive as long
 * JSON-ish blobs prefixed "Error:"; keep the substance, drop the noise.
 */
export function toUserMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err)
  return msg.length > 200 ? `${msg.slice(0, 200)}…` : msg
}
