import type { Client } from '@notionhq/client'

type NotionDatabaseResult = Awaited<
  ReturnType<Client['databases']['query']>
>['results'][number]
type PageObjectResponse = Extract<
  NotionDatabaseResult,
  { object: 'page'; properties: unknown }
>
type NotionProperty = PageObjectResponse['properties'][string]
type RichTextProperty = Extract<NotionProperty, { type: 'rich_text' }>
export type RichTextItemResponse = RichTextProperty['rich_text'][number]

type TextRichTextItem = Extract<RichTextItemResponse, { type: 'text' }>

export function convertNotionRichTextToMd(
  items: RichTextItemResponse[]
): string {
  return mergeAdjacentTextItems(items).map(convertItem).join('')
}

function mergeAdjacentTextItems(
  items: RichTextItemResponse[]
): RichTextItemResponse[] {
  const merged: RichTextItemResponse[] = []

  for (const item of items) {
    const previous = merged.at(-1)

    if (
      previous?.type === 'text' &&
      item.type === 'text' &&
      haveSameFormatting(previous, item)
    ) {
      merged[merged.length - 1] = {
        ...previous,
        text: {
          ...previous.text,
          content: previous.text.content + item.text.content,
        },
        plain_text: previous.plain_text + item.plain_text,
      }
      continue
    }

    merged.push(item)
  }

  return merged
}

function haveSameFormatting(
  first: TextRichTextItem,
  second: TextRichTextItem
): boolean {
  const firstAnnotations = first.annotations
  const secondAnnotations = second.annotations

  return (
    firstAnnotations.bold === secondAnnotations.bold &&
    firstAnnotations.italic === secondAnnotations.italic &&
    firstAnnotations.strikethrough === secondAnnotations.strikethrough &&
    firstAnnotations.underline === secondAnnotations.underline &&
    firstAnnotations.code === secondAnnotations.code &&
    (first.text.link?.url ?? null) === (second.text.link?.url ?? null)
  )
}

/** Raw text of the property, without Markdown formatting (links included). */
export function convertNotionRichTextToPlainText(
  items: RichTextItemResponse[]
): string {
  return items.map((item) => item.plain_text).join('')
}

function convertItem(item: RichTextItemResponse): string {
  if (item.type !== 'text') return item.plain_text

  return preserveWhiteSpaces(item.text.content, (content) => {
    let text = content
    const { bold, italic, strikethrough, underline, code } = item.annotations
    const link = item.text.link?.url

    if (code) text = `\`${text}\``
    if (strikethrough) text = `~~${text}~~`
    if (underline) text = `<u>${text}</u>`
    if (italic) text = `*${text}*`
    if (bold) text = `**${text}**`
    if (link) text = `[${text}](${link})`

    return text
  })
}

function preserveWhiteSpaces(
  content: string,
  transform: (content: string) => string
): string {
  const trimmedStart = content.trimStart()
  const leadingWhitespace = content.slice(
    0,
    content.length - trimmedStart.length
  )
  const trimmed = trimmedStart.trimEnd()
  const trailingWhitespace = trimmedStart.slice(trimmed.length)

  if (!trimmed) return content

  return `${leadingWhitespace}${transform(trimmed)}${trailingWhitespace}`
}
