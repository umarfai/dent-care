// Разметка Schema.org для поисковиков. Символ "<" экранируем, чтобы текст не мог закрыть тег script.
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  )
}
