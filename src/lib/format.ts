/** Skill ids are engine identifiers ("sentence_order"); show people words. */
export function formatSkill(id: string): string {
  return id.replace(/_/g, ' ')
}
