// Automatic English version of the CMS content.
//
// Every text a visitor can read in a CMS row is listed here, table by table.
// Its machine translation is kept in the row's `i18n_auto` column, with the
// French it was made from, so a text is translated again only when its French
// changes:
//   { en: { …same shape as the row… }, sources: { en: { 'data.items.0.title': 'French' } } }
// What the admin writes in « Version anglaise » (`i18n`) is laid over it.
//
// No imports: the Edge Function (Deno) and the site (Vite) both use this file.

export const AUTO_LOCALE = 'en'

export type Row = Record<string, unknown>

export interface AutoTranslations {
  en?: Row
  sources?: { en?: Record<string, string> }
}

/** One French text of a row and where its translation goes (`data.items.0.title`). */
export interface SourceText {
  path: string
  french: string
}

/** A text read from another column than the one it is shown as. */
interface AliasedField {
  path: string
  from: string
}

export type TextField = string | AliasedField

const LIST_MARK = '[]'

// `items[].title` stands for the title of every item of the list.
export const TEXT_FIELDS: Record<string, TextField[]> = {
  sections: [
    // A section's eyebrow is its `type` (« À propos ») until it is translated.
    { path: 'eyebrow', from: 'type' },
    'title',
    'body',
    'data.buttonLabel',
    'data.items[].title',
    'data.items[].desc',
    'data.items[].caption',
  ],
  team_members: ['role', 'bio'],
  portfolio_items: ['title', 'category', 'description'],
  nav_items: ['label'],
  services: ['title', 'description'],
  articles: ['title', 'category', 'date', 'excerpt', 'body'],
  testimonials: ['quote', 'author_role'],
  reviews: ['message', 'author_role'],
  pricing_items: ['group_title', 'name', 'description', 'price'],
  pricing_formulas: ['name', 'price', 'features[]'],
  promotions: [
    'title',
    'subtitle',
    'category',
    'body',
    'details',
    'conditions',
    'valid_until',
    'codes[].label',
    'codes[].description',
  ],
}

export const AUTO_TRANSLATED_TABLES = Object.keys(TEXT_FIELDS)

export function isAutoTranslatedTable(table: string): boolean {
  return table in TEXT_FIELDS
}

/** The French texts of `row` that its English version needs. */
export function sourceTexts(table: string, row: Row): SourceText[] {
  return (TEXT_FIELDS[table] ?? []).flatMap((field) =>
    typeof field === 'string' ? expandField(row, field) : aliasedText(row, field),
  )
}

/** The texts whose translation is missing or was made from another French text. */
export function textsToTranslate(texts: SourceText[], auto: AutoTranslations): SourceText[] {
  return texts.filter((text) => currentTranslation(text, auto) === undefined)
}

/** Whether `i18n_auto` already matches the row: nothing to translate, nothing to drop. */
export function isUpToDate(texts: SourceText[], auto: AutoTranslations): boolean {
  const recordedTexts = Object.keys(auto.sources?.en ?? {}).length
  return recordedTexts === texts.length && textsToTranslate(texts, auto).length === 0
}

/**
 * The new `i18n_auto` of a row: current translations are kept, `translated`
 * ones (path → English) are added, texts the row no longer has are dropped.
 */
export function buildAutoTranslations(
  texts: SourceText[],
  auto: AutoTranslations,
  translated: Map<string, string>,
): AutoTranslations {
  const en: Row = {}
  const sources: Record<string, string> = {}
  for (const text of texts) {
    const english = translated.get(text.path) ?? currentTranslation(text, auto)
    if (english === undefined) continue
    setPath(en, text.path, english)
    sources[text.path] = text.french
  }
  return { en, sources: { en: sources } }
}

/** The English of `text` if it was made from its French as it is now. */
function currentTranslation(text: SourceText, auto: AutoTranslations): string | undefined {
  const english = getPath(auto.en, text.path)
  const isCurrent = isText(english) && auto.sources?.en?.[text.path] === text.french
  return isCurrent ? english : undefined
}

function expandField(row: Row, field: string): SourceText[] {
  const [listPath, itemPath] = splitAtList(field)
  if (itemPath === undefined) return textAt(row, field)

  const list = getPath(row, listPath)
  if (!Array.isArray(list)) return []
  return list.flatMap((item, index) => {
    const path = itemPath ? `${listPath}.${index}.${itemPath}` : `${listPath}.${index}`
    const value = itemPath ? getPath(item, itemPath) : item
    return isText(value) ? [{ path, french: value }] : []
  })
}

function textAt(row: Row, path: string): SourceText[] {
  const value = getPath(row, path)
  return isText(value) ? [{ path, french: value }] : []
}

function aliasedText(row: Row, { path, from }: AliasedField): SourceText[] {
  return textAt(row, from).map(({ french }) => ({ path, french }))
}

/** 'codes[].label' → ['codes', 'label'], 'features[]' → ['features', ''], 'title' → ['title', undefined]. */
function splitAtList(field: string): [string, string | undefined] {
  const at = field.indexOf(LIST_MARK)
  if (at === -1) return [field, undefined]
  return [field.slice(0, at), field.slice(at + LIST_MARK.length + 1)]
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

function getPath(value: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((node, key) => (isContainer(node) ? (node as Row)[key] : undefined), value)
}

function setPath(target: Row, path: string, value: string): void {
  const keys = path.split('.')
  const parent = keys.slice(0, -1).reduce<Row>((node, key, index) => {
    if (!isContainer(node[key])) node[key] = isIndex(keys[index + 1]) ? [] : {}
    return node[key] as Row
  }, target)
  parent[keys[keys.length - 1]] = value
}

function isContainer(value: unknown): value is Row | unknown[] {
  return typeof value === 'object' && value !== null
}

function isIndex(key: string): boolean {
  return /^\d+$/.test(key)
}
