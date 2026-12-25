import { memo, useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

type Verse = { book_id: string; book_name: string; chapter: number; verse: number; text: string }
type Passage = { reference: string; verses: Verse[]; wholeBook?: boolean }

const translation = 'Almeida Corrigida Fiel'
const source = 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/pt_acf.json'
type BibleBook = { abbrev: string; name: string; chapters: string[][] }
let bibleRequest: Promise<BibleBook[]> | undefined

function loadBible() {
  bibleRequest ??= fetch(source).then(async (response) => {
    if (!response.ok) throw new Error()
    const books: BibleBook[] = await response.json()
    if (books.length !== 66) throw new Error()
    return books
  }).catch((error) => {
    bibleRequest = undefined
    throw error
  })
  return bibleRequest
}

const testaments = [
  {
    title: 'Antigo Testamento',
    groups: [
      { label: 'Lei', palette: 'bg-[#f5e4b9] text-[#614316] border-[#a67831]', books: 'Gênesis|Êxodo|Levítico|Números|Deuteronômio' },
      { label: 'História', palette: 'bg-[#e2ead7] text-[#384d2e] border-[#6d855b]', books: 'Josué|Juízes|Rute|1 Samuel|2 Samuel|1 Reis|2 Reis|1 Crônicas|2 Crônicas|Esdras|Neemias|Ester' },
      { label: 'Poesia e Sabedoria', palette: 'bg-[#f4dfd8] text-[#723a2d] border-[#a96856]', books: 'Jó|Salmos|Provérbios|Eclesiastes|Cantares' },
      { label: 'Profetas Maiores', palette: 'bg-[#e9e2f2] text-[#544067] border-[#856c9d]', books: 'Isaías|Jeremias|Lamentações|Ezequiel|Daniel' },
      { label: 'Profetas Menores', palette: 'bg-[#dcece7] text-[#30544a] border-[#5f8a7d]', books: 'Oséias|Joel|Amós|Obadias|Jonas|Miquéias|Naum|Habacuque|Sofonias|Ageu|Zacarias|Malaquias' },
    ],
  },
  {
    title: 'Novo Testamento',
    groups: [
      { label: 'Evangelhos', palette: 'bg-[#f6e9cc] text-[#634821] border-[#a98747]', books: 'Mateus|Marcos|Lucas|João' },
      { label: 'História da Igreja', palette: 'bg-[#eaf0df] text-[#43552d] border-[#788e57]', books: 'Atos' },
      { label: 'Cartas de Paulo', palette: 'bg-[#e0e9f3] text-[#304b67] border-[#6f89a5]', books: 'Romanos|1 Coríntios|2 Coríntios|Gálatas|Efésios|Filipenses|Colossenses|1 Tessalonicenses|2 Tessalonicenses|1 Timóteo|2 Timóteo|Tito|Filemom' },
      { label: 'Cartas Gerais', palette: 'bg-[#f0e3eb] text-[#653a55] border-[#9b6889]', books: 'Hebreus|Tiago|1 Pedro|2 Pedro|1 João|2 João|3 João|Judas' },
      { label: 'Profecia', palette: 'bg-[#efe0d1] text-[#643d21] border-[#a4744c]', books: 'Apocalipse' },
    ],
  },
]
const initial: Passage = {
  reference: 'João 3:16–18',
  verses: [
    { book_id: 'jo', book_name: 'João', chapter: 3, verse: 16, text: 'Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.' },
    { book_id: 'jo', book_name: 'João', chapter: 3, verse: 17, text: 'Porque Deus enviou o seu Filho ao mundo, não para que condenasse o mundo, mas para que o mundo fosse salvo por ele.' },
    { book_id: 'jo', book_name: 'João', chapter: 3, verse: 18, text: 'Quem crê nele não é condenado; mas quem não crê já está condenado, porquanto não crê no nome do unigênito Filho de Deus.' },
  ],
}

const icons: Record<string, ReactNode> = {
  book: <><path d="M12 6.5C9.5 4.5 6.5 4 3 5v13c3.5-1 6.5-.5 9 1.5 2.5-2 5.5-2.5 9-1.5V5c-3.5-1-6.5-.5-9 1.5Z"/><path d="M12 6.5v13"/></>,
  search: <><circle cx="10.7" cy="10.7" r="5.7"/><path d="m15 15 4.3 4.3"/></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  chevron: <path d="m6 9 6 6 6-6"/>,
  keyboard: <><rect x="2.5" y="5.5" width="19" height="13" rx="2"/><path d="M6.5 9.5h.01m3.65 0h.01m3.65 0h.01m3.65 0h.01m-11 4h.01m3.5 1h4m3.5-1h.01"/></>,
}

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
}

function BookDirectory({ activeBook, onPick }: { activeBook: string; onPick: (book: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)

  return (
    <aside className="flex min-w-0 flex-col rounded-xl border border-[#e4dac9] bg-[#fffcf7] md:sticky md:top-3 md:max-h-[calc(100dvh-1.5rem)]">
      <div className="hidden shrink-0 border-b border-[#e8dfd2] px-4 py-3 md:block">
        <h2 className="font-serif text-xl leading-tight font-medium">Livros da Bíblia</h2>
      </div>
      <button ref={toggle} type="button" aria-expanded={expanded} aria-controls="book-directory" onClick={() => setExpanded(!expanded)} className="mx-1 my-1 flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-left text-sm font-semibold text-[#59452d] hover:bg-[#f5e7c9] md:hidden">
        <span className="flex items-center gap-2"><Icon name="book" size={18}/> Livros da Bíblia</span>
        <span className={expanded ? 'rotate-180' : ''}><Icon name="chevron" size={18}/></span>
      </button>
      <nav id="book-directory" aria-label="Livros da Bíblia por categoria" className={`${expanded ? 'block' : 'hidden'} min-h-0 max-h-[55dvh] overflow-y-auto overscroll-contain px-3 py-3 max-md:border-t max-md:border-[#e8dfd2] md:block md:max-h-none`}>
        <div className="grid gap-4">
          {testaments.map(({ title, groups }) => (
            <section key={title} className="min-w-0">
              <h3 className="mb-2 text-sm font-semibold text-[#59452d]">{title}</h3>
              <div className="space-y-2">
                {groups.map(({ label, palette, books }) => (
                  <div key={label} className={`rounded-md border-l-2 px-1.5 pt-1.5 pb-1 ${palette}`}>
                    <h4 className="mb-1 px-1.5 text-sm font-semibold">{label}</h4>
                    <ul className="grid grid-cols-2 gap-x-1">
                      {books.split('|').map((book) => (
                        <li key={book}>
                          <button type="button" aria-current={activeBook === book ? 'true' : undefined} onClick={() => {
                            if (toggle.current?.getClientRects().length) {
                              setExpanded(false)
                              toggle.current.focus()
                            }
                            onPick(book)
                          }} className={`min-h-11 w-full cursor-pointer rounded-md px-1.5 py-1 text-left text-sm leading-tight hyphens-auto [overflow-wrap:anywhere] ${activeBook === book ? 'bg-[#3e3024] font-semibold text-[#fff8e9]' : 'hover:bg-[#fffcf7]/75 hover:underline'}`}>{book}</button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </nav>
    </aside>
  )
}

function normalizeReference(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/[–—]/g, '-').replace(/,/g, ':').replace(/\s*([:-])\s*/g, '$1').replace(/\s+/g, ' ').replace(/(\d) (?=\d)/g, '$1:')
}

function findPassage(books: BibleBook[], match: RegExpMatchArray): Passage | undefined {
  const [, name, chapterText, verseText, endText, endVerseText] = match
  const aliases: Record<string, string> = { salmo: 'Salmos', canticos: 'Cantares', 'cantico dos canticos': 'Cantares', 'atos dos apostolos': 'Atos' }
  const bookKey = (value: string) => normalizeReference(value).replace(/[.\s]/g, '')
  // Match full names first: "Jó" and the abbreviation for "João" share a key.
  const book = books.find((item) => bookKey(item.name) === bookKey(aliases[name] || name))
    ?? books.find((item) => bookKey(item.abbrev) === bookKey(name))
  if (!book) return
  const wholeBook = chapterText === undefined
  const startChapter = wholeBook ? 1 : Number(chapterText)
  const endChapter = wholeBook ? book.chapters.length : endText && (!verseText || endVerseText) ? Number(endText) : startChapter
  const startVerse = verseText ? Number(verseText) : 1
  const endVerse = endVerseText ? Number(endVerseText) : verseText ? Number(endText ?? verseText) : book.chapters[endChapter - 1]?.length
  if (!book.chapters[startChapter - 1] || !endVerse || startVerse < 1
      || startVerse > book.chapters[startChapter - 1].length || endChapter < startChapter
      || endVerse > (book.chapters[endChapter - 1]?.length ?? 0)
      || (startChapter === endChapter && endVerse < startVerse)) return

  const verses: Verse[] = []
  for (let chapter = startChapter; chapter <= endChapter; chapter++) {
    const lines = book.chapters[chapter - 1]
    const from = chapter === startChapter ? startVerse : 1
    const to = chapter === endChapter ? endVerse : lines.length
    for (let verse = from; verse <= to; verse++) {
      verses.push({ book_id: book.abbrev, book_name: book.name, chapter, verse, text: lines[verse - 1] })
    }
  }
  const location = !verseText
    ? `${startChapter}${endChapter !== startChapter ? `–${endChapter}` : ''}`
    : `${startChapter}:${startVerse}${endChapter !== startChapter ? `–${endChapter}:${endVerse}` : endVerse !== startVerse ? `–${endVerse}` : ''}`
  return { reference: wholeBook ? book.name : `${book.name} ${location}`, verses, wholeBook }
}

function groupChapters(verses: Verse[]) {
  const chapters: { number: number; verses: Verse[] }[] = []
  for (const verse of verses) {
    const last = chapters.at(-1)
    if (last?.number === verse.chapter) last.verses.push(verse)
    else chapters.push({ number: verse.chapter, verses: [verse] })
  }
  return chapters
}

const PassageText = memo(function PassageText({ passage }: { passage: Passage }) {
  const chapters = groupChapters(passage.verses)
  const showHeadings = passage.wholeBook || chapters.length > 1

  return (
    <div className="max-w-[73ch] space-y-5 px-4 py-4 sm:px-6 sm:py-5">
      {chapters.map(({ number, verses }, index) => (
        <div key={number} className={`space-y-3 ${index > 0 ? 'border-t border-[#e8dfd2] pt-4' : ''}`}>
          {showHeadings && <h3 className="text-sm font-semibold text-[#67513a]">Capítulo {number}</h3>}
          {verses.map((verse) => (
            <p key={verse.verse} className="grid grid-cols-[1.6rem_minmax(0,1fr)] items-baseline gap-2.5">
              <span className="text-right text-sm font-semibold tabular-nums text-[#8a602d]">{verse.verse}</span>
              <span className="font-serif text-[clamp(1rem,1.65vw,1.2rem)] leading-relaxed text-[#352b20]">{verse.text.trim()}</span>
            </p>
          ))}
        </div>
      ))}
    </div>
  )
})

export default function App() {
  const [query, setQuery] = useState('')
  const [passage, setPassage] = useState(initial)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const [typeToSearch, setTypeToSearch] = useState(true)
  const request = useRef<AbortController | null>(null)
  const lookupTimer = useRef<number | undefined>(undefined)
  const input = useRef<HTMLInputElement>(null)
  const reader = useRef<HTMLElement>(null)
  const cache = useRef(new Map([[normalizeReference(initial.reference), initial]]))

  useEffect(() => () => {
    window.clearTimeout(lookupTimer.current)
    request.current?.abort()
  }, [])
  useEffect(() => {
    if (!copyStatus) return
    const timer = window.setTimeout(() => setCopyStatus(''), 2500)
    return () => window.clearTimeout(timer)
  }, [copyStatus])

  async function read(value: string, reveal: boolean | 'directory' = false) {
    window.clearTimeout(lookupTimer.current)
    request.current?.abort()
    const reference = normalizeReference(value)
    setError('')
    setCopyStatus('')
    setPending(false)
    const match = reference.match(/^((?:[1-3]\s*)?[a-z][a-z.\s]*?)(?:\s*(\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?)?$/)
    if (!match || (match[5] && !match[3])) {
      if (reveal) {
        setError('Informe o nome ou a sigla do livro.')
        input.current?.focus()
      }
      return
    }

    function show(result: Passage) {
      setPassage(result)
      if (reveal) {
        window.requestAnimationFrame(() => {
          const panel = reader.current
          if (!panel) return
          if (window.matchMedia('(width < 48rem)').matches) {
            if (reveal === 'directory') panel.focus({ preventScroll: true })
            panel.scrollIntoView({ block: 'start' })
          } else if (reveal === 'directory') {
            const top = panel.getBoundingClientRect().top
            if (top < 0 || top > window.innerHeight - 160) panel.scrollIntoView({ block: 'start' })
          }
        })
      }
    }

    const key = reference.toLowerCase()
    const known = cache.current.get(key)
    if (known) { show(known); return }

    const controller = new AbortController()
    request.current = controller
    setPending(true)
    try {
      const books = await loadBible()
      if (controller.signal.aborted) return
      const result = findPassage(books, match)
      if (!result) {
        if (match[2]) setError('Passagem não encontrada. Confira o livro, o capítulo e o versículo.')
        else if (reveal) setError('Livro não encontrado. Confira o nome ou a sigla.')
        return
      }
      cache.current.set(key, result)
      show(result)
    } catch {
      if (!controller.signal.aborted) setError('Não foi possível carregar a passagem. Confira sua conexão e tente novamente.')
    } finally {
      if (!controller.signal.aborted) setPending(false)
    }
  }

  function updateQuery(value: string) {
    request.current?.abort()
    window.clearTimeout(lookupTimer.current)
    setPending(false)
    setError('')
    setQuery(value)
    lookupTimer.current = window.setTimeout(() => { void read(value) }, 500)
  }

  useEffect(() => {
    if (!typeToSearch) return
    const desktop = window.matchMedia('(hover: hover) and (pointer: fine)')

    function startTyping(event: KeyboardEvent) {
      const field = input.current
      if (!desktop.matches || !field || event.defaultPrevented || event.isComposing
        || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target instanceof Element && (
        event.target.closest('input, textarea, select, [role="textbox"]')
        || (event.target instanceof HTMLElement && event.target.isContentEditable)
      )) return
      if (event.key === 'Dead') {
        field.focus()
        field.select()
        return
      }
      if (!/^[\p{L}\d]$/u.test(event.key)) return
      event.preventDefault()
      field.focus()
      updateQuery(event.key)
    }

    window.addEventListener('keydown', startTyping)
    return () => window.removeEventListener('keydown', startTyping)
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void read(query, true)
  }

  async function copyPassage() {
    try {
      await navigator.clipboard.writeText(`${passage.reference} (ACF)\n\n${passage.verses.map((verse) => `${verse.chapter}:${verse.verse} ${verse.text.trim()}`).join('\n')}`)
      setCopyStatus('Copiado')
    } catch {
      setCopyStatus('Não foi possível copiar')
    }
  }

  const first = passage.verses[0]

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-[#e4dbcb]">
        <div className="mx-auto flex min-h-14 max-w-[1180px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-[#332c22] text-[#f9ebcb]"><Icon name="book" size={18}/></span>
            <h1 className="font-serif text-[23px] leading-none font-semibold tracking-[-.035em]">Escritura<span className="text-[#966222]">.</span></h1>
          </div>
          <button type="button" aria-label="Atalho: digitar para buscar" aria-pressed={typeToSearch} title={typeToSearch ? 'Desativar digitação fora da busca' : 'Ativar digitação fora da busca'} onClick={() => setTypeToSearch(!typeToSearch)} className={`hidden size-11 shrink-0 cursor-pointer place-items-center rounded-lg [@media(hover:hover)_and_(pointer:fine)]:grid ${typeToSearch ? 'bg-[#eee4d3] text-[#59452d]' : 'text-[#675b4b] hover:bg-[#eee4d3]'}`}><Icon name="keyboard" size={19}/></button>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1180px] flex-1 items-start gap-3 px-4 pt-4 pb-6 sm:px-6 md:grid-cols-[minmax(14rem,0.72fr)_minmax(0,2fr)] md:gap-5 md:pt-5">
        <BookDirectory activeBook={first.book_name} onPick={(book) => {
          const reference = `${book} 1`
          setQuery(reference)
          void read(reference, 'directory')
        }}/>
        <div className="grid min-w-0 gap-3 md:gap-4">
          <form role="search" aria-label="Buscar passagem" onSubmit={submit}>
            <div className="flex items-center rounded-xl border border-[#daceba] bg-[#fffcf7] focus-within:border-[#8a602d] focus-within:ring-2 focus-within:ring-[#b58a50]">
              <button type="submit" aria-label="Buscar" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-[#6f5534] hover:bg-[#f3eadb]"><Icon name="search" size={18}/></button>
              <input ref={input} value={query} onChange={(event) => updateQuery(event.target.value)} placeholder="Buscar passagem" aria-label="Passagem" aria-invalid={Boolean(error)} aria-describedby={error ? 'search-error' : undefined} autoComplete="off" spellCheck={false} enterKeyHint="search" className="min-h-11 w-full min-w-0 rounded-lg bg-transparent pr-3 text-base placeholder:text-[#746757] focus-visible:outline-none md:text-sm"/>
            </div>
            {error && <p id="search-error" role="alert" className="mt-1.5 px-1 text-sm text-[#822f25]">{error}</p>}
          </form>
          <div role="status" className={pending || copyStatus ? 'px-1 text-sm text-[#675b4b]' : 'sr-only'}>
            {pending ? 'Carregando…' : copyStatus || passage.reference}
          </div>

          <section ref={reader} tabIndex={-1} aria-label="Leitor de passagens" className="min-w-0 scroll-mt-3 rounded-xl border border-[#e4dac9] bg-[#fffcf7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#705231]">
            <div className="flex items-center justify-between gap-2 border-b border-[#e8dfd2] px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <h2 className="font-serif text-[clamp(1.55rem,3vw,2.25rem)] leading-tight font-medium tracking-[-.04em]">{passage.reference}</h2>
                <span title={translation} className="mt-1.5 inline-block rounded bg-[#f2e6ce] px-1.5 py-0.5 text-xs font-semibold tracking-wide text-[#62481f]"><span aria-hidden="true">ACF</span><span className="sr-only">{translation}</span></span>
              </div>
              <button onClick={copyPassage} type="button" aria-label={copyStatus || 'Copiar passagem'} title={copyStatus || 'Copiar passagem'} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-[#62513c] hover:bg-[#f5eee2]"><Icon name={copyStatus === 'Copiado' ? 'check' : 'copy'} size={17}/></button>
            </div>
            <div aria-busy={pending}>
              <PassageText passage={passage}/>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-[#e4dbcb] text-sm text-[#675e52]">
        <div className="mx-auto flex max-w-[1180px] justify-end px-4 sm:px-6">
          <a href="https://github.com/thiagobodruk/bible" className="inline-flex min-h-11 items-center hover:underline">Fonte do texto ACF</a>
        </div>
      </footer>
    </div>
  )
}
