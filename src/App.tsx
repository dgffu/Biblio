import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

type Verse = { book_id: string; book_name: string; chapter: number; verse: number; text: string }
type Passage = { reference: string; verses: Verse[] }

const examples = ['John 3:16–18', 'Psalm 23', 'Romans 8:28']
const initial: Passage = {
  reference: 'John 3:16–18',
  verses: [
    { book_id: 'JHN', book_name: 'John', chapter: 3, verse: 16, text: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.' },
    { book_id: 'JHN', book_name: 'John', chapter: 3, verse: 17, text: 'For God sent not his Son into the world to condemn the world; but that the world through him might be saved.' },
    { book_id: 'JHN', book_name: 'John', chapter: 3, verse: 18, text: 'He that believeth on him is not condemned: but he that believeth not is condemned already, because he hath not believed in the name of the only begotten Son of God.' },
  ],
}

const icons: Record<string, ReactNode> = {
  book: <><path d="M12 6.5C9.5 4.5 6.5 4 3 5v13c3.5-1 6.5-.5 9 1.5 2.5-2 5.5-2.5 9-1.5V5c-3.5-1-6.5-.5-9 1.5Z"/><path d="M12 6.5v13"/></>,
  search: <><circle cx="10.7" cy="10.7" r="5.7"/><path d="m15 15 4.3 4.3"/></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
}

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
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
  return value.trim().replace(/[–—]/g, '-').replace(/\s*([:-])\s*/g, '$1').replace(/\s+/g, ' ')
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

  async function read(value: string, reveal = false) {
    window.clearTimeout(lookupTimer.current)
    request.current?.abort()
    const reference = normalizeReference(value)
    setError('')
    setCopyStatus('')
    setPending(false)
    if (!/^(?:[1-3]\s*)?[a-z][a-z.\s]*\d+(?::\d+)?(?:-\d+(?::\d+)?)?$/i.test(reference)) {
      if (reveal) {
        setError('Enter a book and chapter, like Psalm 23 or John 3:16.')
        input.current?.focus()
      }
      return
    }

    function show(result: Passage) {
      setPassage(result)
      if (reveal && window.matchMedia('(max-width: 767px)').matches) {
        window.requestAnimationFrame(() => reader.current?.scrollIntoView({ block: 'start' }))
      }
    }

    const key = reference.toLowerCase()
    const known = cache.current.get(key)
    if (known) { show(known); return }

    const controller = new AbortController()
    request.current = controller
    setPending(true)
    try {
      const response = await fetch(`https://bible-api.com/${encodeURIComponent(reference)}?translation=kjv`, { signal: controller.signal })
      if (response.status === 400 || response.status === 404) {
        setError("That passage wasn’t found. Check the book, chapter, and verse.")
        return
      }
      if (!response.ok) throw new Error()
      const result: Passage = await response.json()
      if (controller.signal.aborted) return
      if (!result.verses?.length) {
        setError("That passage wasn’t found. Check the book, chapter, and verse.")
        return
      }
      const formatted = { ...result, reference: result.reference.replace(/(\d)-(?=\d)/g, '$1–') }
      cache.current.set(key, formatted)
      show(formatted)
    } catch {
      if (!controller.signal.aborted) setError('Could not load the passage. Check your connection and try again.')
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
      await navigator.clipboard.writeText(`${passage.reference} (KJV)\n\n${passage.verses.map((verse) => `${verse.verse} ${verse.text.trim()}`).join('\n')}`)
      setCopyStatus('Copied')
    } catch {
      setCopyStatus('Copy unavailable')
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
            <span className="font-serif text-[27px] leading-none font-semibold tracking-[-.035em]">Scripture<span className="text-[#966222]">.</span></span>
          </div>
          <span className="hidden text-sm text-[#675e52] sm:block">A quiet place to read the Bible</span>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1440px] flex-1 items-start gap-6 px-5 pt-8 pb-9 sm:px-9 md:grid-cols-[minmax(265px,0.86fr)_minmax(0,1.6fr)] md:pt-12 lg:gap-8 lg:px-14 lg:pt-16">
        <aside className="relative isolate flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#e2cc9d] bg-[#f5e7c9]">
          <div className="px-6 pt-8 sm:px-8 lg:px-9 lg:pt-10">
            <div className="mb-5 flex items-center gap-2.5"><span className="h-px w-5 bg-[#99713c]"/><p className={meta}>Passage finder</p></div>
            <h1 className="font-serif text-[clamp(2.6rem,4.1vw,4.1rem)] leading-[.97] font-medium tracking-[-.065em]">Find a<br className="hidden md:block"/> passage<span className="text-[#966222]">.</span></h1>
            <p className="mt-5 max-w-[28ch] text-[15px] leading-[1.65] text-[#594a35]">Enter a book, chapter, or verse to go straight to the words you’re looking for.</p>
            <form className="mt-7" onSubmit={submit}>
              <label htmlFor="reference" className="mb-2 block text-sm font-semibold">Scripture reference</label>
              <div className="flex min-h-[54px] items-center gap-2 rounded-lg border border-[#cbb48a] bg-[#fffbf2] px-3 focus-within:border-[#705231]">
                <span className="shrink-0 text-[#796445]"><Icon name="search" size={19}/></span>
                <input id="reference" ref={input} value={query} onChange={(event) => updateQuery(event.target.value)} placeholder="e.g. John 3:16" autoComplete="off" spellCheck={false} aria-describedby="reference-help" className="min-h-12 w-full min-w-0 rounded bg-transparent text-base placeholder:text-[#6f6352] focus-visible:outline-offset-0"/>
              </div>
              <button className="mt-3 flex min-h-[50px] w-full cursor-pointer items-center justify-between rounded-lg bg-[#352c21] px-4 text-[15px] font-semibold text-[#fff8e9] transition-colors hover:bg-[#59422b]" type="submit">
                <span>Read passage</span><Icon name="arrow" size={18}/>
              </button>
              <p id="reference-help" className="mt-4 text-sm font-medium text-[#594a35]">Try an example</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {examples.map((example) => (
                  <button key={example} type="button" onClick={() => { setQuery(example); void read(example, true) }} className="min-h-11 cursor-pointer rounded-full border border-[#cbb48a] px-3 text-sm whitespace-nowrap text-[#53422b] transition-colors hover:bg-[#e9d4a8]">{example}</button>
                ))}
              </div>
              {error && <p role="alert" className="mt-3 text-sm leading-relaxed text-[#822f25]">{error}</p>}
            </form>
          </div>
          <div className="mt-1 max-md:max-h-36 max-md:overflow-hidden"><Landscape/></div>
        </aside>

        <section ref={reader} aria-label="Passage reader" className="min-w-0 scroll-mt-4 rounded-2xl border border-[#e4dac9] bg-[#fffcf7] shadow-[0_4px_20px_#49351c08]">
          <div className="border-b border-[#e8dfd2] px-6 pt-8 pb-7 sm:px-9 lg:px-12 lg:pt-10">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <p className={`${meta} flex items-center gap-2.5`}><Icon name="book" size={17}/> The reading room</p>
              <button onClick={copyPassage} type="button" className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#e2d7c6] px-3 text-sm font-medium text-[#62513c] transition-colors hover:bg-[#f5eee2]"><Icon name={copyStatus === 'Copied' ? 'check' : 'copy'} size={17}/><span>{copyStatus || 'Copy passage'}</span></button>
            </div>
            <h2 className="mt-5 font-serif text-[clamp(2.75rem,5.1vw,5.1rem)] leading-[.99] font-medium tracking-[-.065em]">{passage.reference}</h2>
            <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#675b4b]"><span className="rounded bg-[#f2e6ce] px-2 py-0.5 text-xs font-bold tracking-[.07em] text-[#62481f]">KJV</span><span>King James Version</span></p>
          </div>
          <div aria-busy={pending} className="px-6 pt-7 pb-8 sm:px-9 lg:px-12 lg:pt-8 lg:pb-10">
            <div className="mb-5 flex items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full border border-[#e6d5b7] text-[#8a602d]" aria-hidden="true">✧</span><p className={meta}>{first.book_name} <span className="px-0.5">/</span> Chapter {first.chapter}</p></div>
            <div className="space-y-4">
              {passage.verses.map((verse) => (
                <p key={`${verse.book_id}-${verse.chapter}-${verse.verse}`} className="grid grid-cols-[1.7rem_minmax(0,1fr)] items-baseline gap-3 sm:gap-4">
                  <span className="text-right text-sm font-semibold tabular-nums text-[#8a602d]">{verse.chapter !== first.chapter ? `${verse.chapter}:${verse.verse}` : verse.verse}</span>
                  <span className="font-serif text-[clamp(1.25rem,2vw,1.65rem)] leading-[1.47] text-[#352b20]">{verse.text.trim()}</span>
                </p>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e8dfd2] px-6 py-4 text-sm text-[#675b4b] sm:px-9 lg:px-12">
            <span>{passage.verses.length} {passage.verses.length === 1 ? 'verse' : 'verses'}</span>
            <span role="status">{pending ? 'Loading passage…' : copyStatus || passage.reference}</span>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#e4dbcb] text-sm text-[#675e52]">
        <div className="mx-auto flex min-h-[60px] max-w-[1440px] flex-wrap items-center justify-between gap-x-5 gap-y-1 px-5 py-3 sm:px-9 lg:px-14">
          <span className="flex items-center gap-2"><Icon name="book" size={16}/> Scripture</span>
          <span>King James Version</span>
        </div>
      </footer>
    </div>
  )
}
