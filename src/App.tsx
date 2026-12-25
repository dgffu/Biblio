import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

type Verse = { book_id: string; book_name: string; chapter: number; verse: number; text: string }
type Passage = { reference: string; verses: Verse[] }

const examples = ['João 3:16–18', 'Salmos 23', 'Romanos 8:28']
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
  reference: examples[0],
  verses: [
    { book_id: 'jo', book_name: 'João', chapter: 3, verse: 16, text: 'Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.' },
    { book_id: 'jo', book_name: 'João', chapter: 3, verse: 17, text: 'Porque Deus enviou o seu Filho ao mundo, não para que condenasse o mundo, mas para que o mundo fosse salvo por ele.' },
    { book_id: 'jo', book_name: 'João', chapter: 3, verse: 18, text: 'Quem crê nele não é condenado; mas quem não crê já está condenado, porquanto não crê no nome do unigênito Filho de Deus.' },
  ],
}

const icons: Record<string, ReactNode> = {
  book: <><path d="M12 6.5C9.5 4.5 6.5 4 3 5v13c3.5-1 6.5-.5 9 1.5 2.5-2 5.5-2.5 9-1.5V5c-3.5-1-6.5-.5-9 1.5Z"/><path d="M12 6.5v13"/></>,
  search: <><circle cx="10.7" cy="10.7" r="5.7"/><path d="m15 15 4.3 4.3"/></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  chevron: <path d="m6 9 6 6 6-6"/>,
}

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
}

function BookDirectory({ activeBook, onPick }: { activeBook: string; onPick: (book: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)

  return (
    <aside className="flex min-w-0 flex-col rounded-2xl border border-[#e4dac9] bg-[#fffcf7] md:sticky md:top-4 md:max-h-[calc(100dvh-2rem)]">
      <div className="hidden shrink-0 border-b border-[#e8dfd2] px-5 py-5 md:block lg:px-6">
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#6a5433]"><Icon name="book" size={17}/> Navegação</p>
        <h2 className="font-serif text-3xl leading-tight font-medium tracking-tight">Livros da Bíblia</h2>
        <p className="mt-1 text-sm text-[#675b4b]">66 livros em ordem bíblica</p>
      </div>
      <button ref={toggle} type="button" aria-expanded={expanded} aria-controls="book-directory" onClick={() => setExpanded(!expanded)} className="mx-2 my-1 flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-left text-sm font-semibold text-[#59452d] hover:bg-[#f5e7c9] md:hidden">
        <span className="flex items-center gap-2"><Icon name="book" size={18}/> Livros da Bíblia</span>
        <span className={expanded ? 'rotate-180' : ''}><Icon name="chevron" size={18}/></span>
      </button>
      <nav id="book-directory" aria-label="Livros da Bíblia por categoria" className={`${expanded ? 'block' : 'hidden'} min-h-0 max-h-[55dvh] overflow-y-auto overscroll-contain px-4 pt-3 pb-5 max-md:border-t max-md:border-[#e8dfd2] md:block md:max-h-none lg:px-5`}>
        <div className="grid gap-6">
          {testaments.map(({ title, groups }) => (
            <section key={title} className="min-w-0">
              <h3 className="mb-3 font-serif text-2xl font-medium">{title}</h3>
              <div className="space-y-3">
                {groups.map(({ label, palette, books }) => (
                  <div key={label} className={`rounded-lg border-l-4 px-2.5 pt-2.5 pb-2 ${palette}`}>
                    <h4 className="mb-2 px-1 text-sm font-bold">{label}</h4>
                    <ul className="grid grid-cols-2 gap-1">
                      {books.split('|').map((book) => (
                        <li key={book}>
                          <button type="button" aria-current={activeBook === book ? 'true' : undefined} onClick={() => {
                            if (toggle.current?.getClientRects().length) {
                              setExpanded(false)
                              toggle.current.focus()
                            }
                            onPick(book)
                          }} className={`min-h-11 w-full cursor-pointer rounded-md px-2 py-1.5 text-left text-sm leading-snug hyphens-auto [overflow-wrap:anywhere] ${activeBook === book ? 'bg-[#3e3024] font-semibold text-[#fff8e9]' : 'bg-[#fffcf7]/65 font-medium hover:bg-[#fffcf7] hover:underline'}`}>{book}</button>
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

function Landscape() {
  const ridges = [
    'M-15 166Q39 158 71 139T133 119Q153 120 174 133T212 149Q242 148 273 128T332 121Q363 124 410 146V212H-15Z',
    'M-15 170Q26 145 56 146T126 169Q159 180 187 161T246 150Q278 157 299 168T354 160Q377 147 410 153V212H-15Z',
    'M-15 182Q34 177 62 182T122 184Q170 175 200 182T255 193Q278 188 312 180T410 183V212H-15Z',
  ]
  return (
    <svg className="h-auto w-full text-[#76613d]" viewBox="0 0 390 204" fill="none" aria-hidden="true">
      <defs>
        <clipPath id="horizon"><path d={ridges[0]}/></clipPath>
        <pattern id="etch" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M-1 4 4-1m-1 5 2-2" stroke="#806c49" strokeWidth=".42"/></pattern>
      </defs>
      <g stroke="currentColor" strokeWidth=".65">
        {Array.from({ length: 29 }, (_, index) => {
          const angle = Math.PI + (index * Math.PI) / 28
          const start = index % 2 === 0 ? 37 : 41
          const end = index % 2 === 0 ? 69 : 55
          return <line key={index} x1={199 + Math.cos(angle) * start} y1={139 + Math.sin(angle) * start} x2={199 + Math.cos(angle) * end} y2={139 + Math.sin(angle) * end}/>
        })}
        <circle cx="199" cy="139" r="29" fill="#dfbf77" />
        <circle cx="199" cy="139" r="25.5" strokeDasharray=".6 2"/>
        <path d="M32 112h45m-27-7h47m-35-6h18m211 8h56m-44-7h24m-1 13h40" opacity=".58"/>
        <path d="m98 81 1.5 4.5L104 87l-4.5 1.5L98 93l-1.5-4.5L92 87l4.5-1.5L98 81Zm196-11 1.2 3.8 3.8 1.2-3.8 1.2-1.2 3.8-1.2-3.8-3.8-1.2 3.8-1.2 1.2-3.8Z"/>
        {ridges.map((ridge, index) => <path key={ridge} d={ridge} fill={['#e8d3a3', '#f0dfb9', '#f4e6c7'][index]}/>)}
      </g>
      <g clipPath="url(#horizon)">
        <path d="M-5 176Q54 154 88 138T147 127Q165 128 184 140T235 153Q210 161 188 161T140 148Q124 141 108 149T50 169L-5 190ZM249 154Q279 132 306 127T351 131L390 145v16q-34-17-59-18t-46 9l-36 13ZM-4 191q50-14 83-5t71-1q31-8 67 2t55 7q35-14 61-12t64 5v18H-4Z" fill="url(#etch)"/>
        {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M-9 ${177 + i * 3}Q27 ${153 + i * 4} 63 ${156 + i * 4}T124 ${174 + i * 3}Q158 ${184 + i * 3} 187 ${166 + i * 4}T246 ${156 + i * 5}Q281 ${169 + i * 4} 309 ${174 + i * 3}T406 ${161 + i * 4}`} stroke="currentColor" strokeWidth=".45" opacity=".68"/>)}
      </g>
    </svg>
  )
}

function normalizeReference(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/[–—]/g, '-').replace(/,/g, ':').replace(/\s*([:-])\s*/g, '$1').replace(/\s+/g, ' ')
}

function findPassage(books: BibleBook[], match: RegExpMatchArray): Passage | undefined {
  const [, name, chapterText, verseText, endText, endVerseText] = match
  const aliases: Record<string, string> = { salmo: 'Salmos', canticos: 'Cantares', 'cantico dos canticos': 'Cantares', 'atos dos apostolos': 'Atos' }
  const bookKey = (value: string) => normalizeReference(value).replace(/[.\s]/g, '')
  // Match full names first: "Jó" and the abbreviation for "João" share a key.
  const book = books.find((item) => bookKey(item.name) === bookKey(aliases[name] || name))
    ?? books.find((item) => bookKey(item.abbrev) === bookKey(name))
  if (!book) return
  const startChapter = Number(chapterText)
  const endChapter = endText && (!verseText || endVerseText) ? Number(endText) : startChapter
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
  return { reference: `${book.name} ${location}`, verses }
}

export default function App() {
  const [query, setQuery] = useState(examples[0])
  const [passage, setPassage] = useState(initial)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const request = useRef<AbortController | null>(null)
  const lookupTimer = useRef<number | undefined>(undefined)
  const input = useRef<HTMLInputElement>(null)
  const reader = useRef<HTMLElement>(null)
  const cache = useRef(new Map([[normalizeReference(examples[0]).toLowerCase(), initial]]))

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
    const match = reference.match(/^((?:[1-3]\s*)?[a-z][a-z.\s]*?)\s*(\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?$/)
    if (!match || (match[5] && !match[3])) {
      if (reveal) {
        setError('Digite um livro e um capítulo, como Salmos 23 ou João 3:16.')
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
        setError('Passagem não encontrada. Confira o livro, o capítulo e o versículo.')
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
  const meta = 'text-sm font-semibold uppercase tracking-[.16em] text-[#6a5433]'

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-[#e4dbcb]">
        <div className="mx-auto flex min-h-[76px] max-w-[1440px] items-center justify-between gap-3 px-5 sm:px-9 lg:px-14">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-[10px] bg-[#332c22] text-[#f9ebcb]"><Icon name="book" size={22}/></span>
            <span className="font-serif text-[27px] leading-none font-semibold tracking-[-.035em]">Escritura<span className="text-[#966222]">.</span></span>
          </div>
          <span className="text-sm font-semibold text-[#675b4b]">Bíblia ACF</span>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1440px] flex-1 items-start gap-5 px-5 pt-6 pb-9 sm:px-9 md:grid-cols-[minmax(15rem,0.72fr)_minmax(0,2fr)] md:gap-6 md:pt-9 lg:gap-8 lg:px-14">
        <BookDirectory activeBook={first.book_name} onPick={(book) => {
          const reference = `${book} 1`
          setQuery(reference)
          void read(reference, 'directory')
        }}/>
        <div className="grid min-w-0 gap-5 md:gap-6">
        <section aria-labelledby="search-title" className="relative isolate min-w-0 overflow-hidden rounded-2xl border border-[#e2cc9d] bg-[#f5e7c9]">
          <div className="relative z-10 px-5 py-5 sm:px-8 lg:px-9">
            <div className="mb-2.5 flex items-center gap-2.5"><span className="h-px w-5 bg-[#99713c]"/><p className={meta}>Busca bíblica</p></div>
            <h1 id="search-title" className="font-serif text-[clamp(2rem,3.5vw,3.4rem)] leading-[1.02] font-medium tracking-[-.055em]">Encontre uma passagem<span className="text-[#966222]">.</span></h1>
            <form className="mt-4 max-w-[37rem]" onSubmit={submit}>
              <label htmlFor="reference" className="mb-2 block text-sm font-semibold">Referência bíblica</label>
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="flex min-h-[54px] items-center gap-2 rounded-lg border border-[#cbb48a] bg-[#fffbf2] px-3 focus-within:border-[#705231]">
                <span className="shrink-0 text-[#796445]"><Icon name="search" size={19}/></span>
                <input id="reference" ref={input} value={query} onChange={(event) => updateQuery(event.target.value)} placeholder="Ex.: João 3:16" autoComplete="off" spellCheck={false} aria-describedby="reference-help" className="min-h-12 w-full min-w-0 rounded bg-transparent text-base placeholder:text-[#6f6352] focus-visible:outline-offset-0"/>
              </div>
              <button className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg bg-[#352c21] px-4 text-[15px] font-semibold text-[#fff8e9] transition-colors hover:bg-[#59422b]" type="submit">
                <span>Ler passagem</span><Icon name="arrow" size={18}/>
              </button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span id="reference-help" className="text-sm font-medium text-[#594a35]">Exemplos:</span>
                {examples.map((example) => (
                  <button key={example} type="button" onClick={() => { setQuery(example); void read(example, true) }} className="min-h-11 cursor-pointer rounded-full border border-[#cbb48a] px-3 text-sm whitespace-nowrap text-[#53422b] transition-colors hover:bg-[#e9d4a8]">{example}</button>
                ))}
              </div>
              {error && <p role="alert" className="mt-3 text-sm leading-relaxed text-[#822f25]">{error}</p>}
            </form>
          </div>
          <div className="pointer-events-none absolute right-0 bottom-0 hidden w-[25%] min-[1250px]:block"><Landscape/></div>
        </section>

        <section ref={reader} tabIndex={-1} aria-label="Leitor de passagens" className="min-w-0 scroll-mt-4 rounded-2xl border border-[#e4dac9] bg-[#fffcf7] shadow-[0_4px_20px_#49351c08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#705231]">
          <div className="border-b border-[#e8dfd2] px-6 pt-8 pb-7 sm:px-9 lg:px-12 lg:pt-10">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <p className={`${meta} flex items-center gap-2.5`}><Icon name="book" size={17}/> Sala de leitura</p>
              <button onClick={copyPassage} type="button" className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#e2d7c6] px-3 text-sm font-medium text-[#62513c] transition-colors hover:bg-[#f5eee2]"><Icon name={copyStatus === 'Copiado' ? 'check' : 'copy'} size={17}/><span>{copyStatus || 'Copiar passagem'}</span></button>
            </div>
            <h2 className="mt-5 font-serif text-[clamp(2.75rem,5.1vw,5.1rem)] leading-[.99] font-medium tracking-[-.065em]">{passage.reference}</h2>
            <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#675b4b]"><span className="rounded bg-[#f2e6ce] px-2 py-0.5 text-xs font-bold tracking-[.07em] text-[#62481f]">ACF</span><span>{translation}</span></p>
          </div>
          <div aria-busy={pending} className="px-6 pt-7 pb-8 sm:px-9 lg:px-12 lg:pt-8 lg:pb-10">
            <div className="mb-5 flex items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full border border-[#e6d5b7] text-[#8a602d]" aria-hidden="true">✧</span><p className={meta}>{first.book_name} <span className="px-0.5">/</span> Capítulo {first.chapter}</p></div>
            <div className="space-y-4">
              {passage.verses.map((verse) => (
                <p key={`${verse.book_id}-${verse.chapter}-${verse.verse}`} className={`grid items-baseline gap-3 sm:gap-4 ${first.chapter !== passage.verses.at(-1)?.chapter ? 'grid-cols-[3.5rem_minmax(0,1fr)]' : 'grid-cols-[1.7rem_minmax(0,1fr)]'}`}>
                  <span className="text-right text-sm font-semibold tabular-nums text-[#8a602d]">{verse.chapter !== first.chapter ? `${verse.chapter}:${verse.verse}` : verse.verse}</span>
                  <span className="font-serif text-[clamp(1.25rem,2vw,1.65rem)] leading-[1.47] text-[#352b20]">{verse.text.trim()}</span>
                </p>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e8dfd2] px-6 py-4 text-sm text-[#675b4b] sm:px-9 lg:px-12">
            <span>{passage.verses.length} {passage.verses.length === 1 ? 'versículo' : 'versículos'}</span>
            <span role="status">{pending ? 'Carregando passagem…' : copyStatus || passage.reference}</span>
          </div>
        </section>
        </div>
      </main>

      <footer className="border-t border-[#e4dbcb] text-sm text-[#675e52]">
        <div className="mx-auto flex min-h-[60px] max-w-[1440px] flex-wrap items-center justify-between gap-x-5 gap-y-1 px-5 py-3 sm:px-9 lg:px-14">
          <span className="flex items-center gap-2"><Icon name="book" size={16}/> Escritura</span>
          <a href="https://github.com/thiagobodruk/bible" className="inline-flex min-h-11 items-center underline underline-offset-4">Fonte do texto ACF</a>
        </div>
      </footer>
    </div>
  )
}
