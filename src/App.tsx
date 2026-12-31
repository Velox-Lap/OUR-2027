import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { personal } from './personalConfig'

const zone = 'Asia/Bangkok'
const dayMs = 86_400_000
const yearStart = Date.UTC(2027, 0, 1)
const yearEnd = Date.UTC(2028, 0, 1)
const demoCode = '000000'
const bootDuration = 3000
const hasCode = /^\d{6}$/.test(personal.passcode)
const storageKey = 'our-2027:v1'
const defaultPrefs = { sound: false, opened: false }
const iconPaths = {
  heart: 'M1 3h5v2h4V3h5v7h-2v2h-2v2H9v2H7v-2H5v-2H3v-2H1z',
  sound: 'M1 6h3l5-4v12l-5-4H1zM11 5h2v6h-2zM14 3h2v10h-2z',
  mute: 'M1 6h3l5-4v12l-5-4H1zM11 6h2v2h-2zM13 8h2v2h-2zM15 6h1v2h-1zM11 10h2v2h-2zM15 10h1v2h-1z',
  terminal: 'M2 3h2v2h2v2h2v2H6v2H4v2H2v-2h2V9h2V7H4V5H2zM9 11h6v2H9z',
  lock: 'M5 1h6v2H5zM3 3h2v4H3zM11 3h2v4h-2zM2 7h12v8H2zM7 9v4h2V9z',
  erase: 'M5 3h10v10H5v-1H4v-1H3v-1H2V9H1V7h1V6h1V5h1V4h1zM6 5v2h2v2H6v2h2V9h2v2h2V9h-2V7h2V5h-2v2H8V5z',
  mail: 'M1 3h14v10H1zM3 5v2h2v2h2v2h2V9h2V7h2V5h-2v2H9v2H7V7H5V5z',
  home: 'M7 1h2v2h2v2h2v2h2v2h-2v6H9v-4H7v4H3V9H1V7h2V5h2V3h2z',
  arrow: 'M8 3h2v2h2v2h2v2h-2v2h-2v2H8v-2h2V9H2V7h8V5H8z',
  clock: 'M4 1h8v2H4zM2 3h2v2H2zM12 3h2v2h-2zM0 5h2v6H0zM14 5h2v6h-2zM2 11h2v2H2zM12 11h2v2h-2zM4 13h8v2H4zM7 4h2v5H7zM9 7h3v2H9z',
  star: 'M7 1h2v4h2v2h4v2h-4v2H9v4H7v-4H5V9H1V7h4V5h2z',
  list: 'M1 2h3v3H1zM6 2h9v3H6zM1 7h3v3H1zM6 7h9v3H6zM1 12h3v3H1zM6 12h9v3H6z',
  jar: 'M4 1h8v3H4zM5 5h6v2h2v7H3V7h2zM5 9v3h2V9z',
  ticket: 'M1 3h14v3h-2v4h2v3H1v-3h2V6H1zM9 5v2h2V5zM9 9v2h2V9z',
  photo: 'M1 2h14v12H1zM3 4v8l4-4 2 2 2-2 2 2V4zM9 5h2v2H9z',
}
type IconName = keyof typeof iconPaths
function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" className={`shrink-0 ${className}`} shapeRendering="crispEdges"><path d={iconPaths[name]} fill="currentColor" fillRule="evenodd" /></svg>
}

const menu = [
  ['จดหมายรายเดือน', 'mail'], ['ลิสต์ที่อยากทำด้วยกัน', 'list'],
  ['โหลเหตุผลที่รัก', 'jar'], ['คูปองของเรา', 'ticket'], ['ไทม์ไลน์ของเรา', 'photo'],
] as const

function bkkDate() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts()
  return ['year', 'month', 'day'].map(k => parts.find(p => p.type === k)?.value).join('-')
}
function dateMs(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN
  const value = Date.parse(`${date}T00:00:00Z`)
  return Number.isFinite(value) && new Date(value).toISOString().slice(0, 10) === date ? value : NaN
}
function readPrefs() {
  try {
    const item = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    return { sound: item?.sound === true, opened: item?.opened === true }
  } catch {
    return defaultPrefs
  }
}
let audio: AudioContext | undefined
function chime() {
  try {
    audio ??= new AudioContext()
    const ctx = audio
    void ctx.resume().then(() => {
      const t = ctx.currentTime
      for (const [i, note] of [523, 660, 784].entries()) {
        const osc = ctx.createOscillator()
        const volume = ctx.createGain()
        const start = t + i * 0.07
        osc.type = 'triangle'
        osc.frequency.value = note
        volume.gain.setValueAtTime(0.065, start)
        volume.gain.exponentialRampToValueAtTime(0.001, start + 0.17)
        osc.connect(volume).connect(ctx.destination)
        osc.start(start)
        osc.stop(start + 0.18)
      }
    }).catch(() => {})
  } catch {
    // Audio is optional.
  }
}

type CatMood = 'idle' | 'worried' | 'happy'
function PixelCat({ celebration, mood, compact }: { celebration: boolean; mood: CatMood; compact: boolean }) {
  return <svg aria-hidden="true" data-mood={mood} className={`h-auto max-w-[65%] ${compact ? 'w-[96px] md:w-[206px]' : 'w-[164px] sm:w-[206px]'}`} viewBox="0 0 112 92" shapeRendering="crispEdges">
    <path fill="#191123" d="M13 81h86v4H13zM25 85h62v4H25z" />
    <path fill="#4f3968" d="M23 80h66v3H23zM34 84h45v2H34z" />
    <path fill="#1a1225" d="M29 9h10v5h5v5h26v-5h5V9h10v5h5v34h5v10h5v-5h9v15h-5v5H91v5H77v5H32v-5H22V68h-5V48h5V14h7z" />
    <path fill="#f2ac85" d="M27 19h5v-5h5v5h5v5h30v-5h5v-5h5v5h5v34h5v9h10v-5h4v10h-5v4H87v5H73v4H36v-5h-8v-9h-6V50h5z" />
    <path fill="#fff4e0" d="M29 20h5v-3h3v7h5v5h29v-5h7v-7h4v4h3v25h4v15h-5v9H72v6H36v-5h-6v-8h-5V48h4z" />
    <path fill="#ff9abd" d="M32 23h5v8h-5zM77 23h5v8h-5zM31 50h9v4h-9zM73 50h9v4h-9z" />
    {mood === 'idle' ? <>
      <path className="origin-center animate-cat-blink motion-reduce:animate-none" fill="#2b2140" d="M38 42h5v8h-5zM70 42h5v8h-5z" />
      <path fill="#2b2140" d="M54 48h5v4h-5zM50 52h4v3h-4zM59 52h4v3h-4z" />
    </> : <path fill="#2b2140" d={mood === 'worried'
      ? 'M36 41h4v-2h5v2h-5v2h-4zM68 39h5v2h4v2h-4v-2h-5zM39 44h4v6h-4zM70 44h4v6h-4zM52 54h3v-3h5v3h3v2h-3v-2h-5v2h-3z'
      : 'M37 48h3v-4h5v4h3v2h-5v-4h-1v4h-5zM66 48h3v-4h5v4h3v2h-5v-4h-1v4h-5zM51 51h12v3h-3v3h-6v-3h-3z'} />}
    <path fill="#2b2140" d="M39 59h13v4h9v-4h13v4h4v10h-4v5h-5v4h-5v4h-5v4h-5v-4h-5v-4h-5v-4h-5v-5h-4V63h4z" />
    <path fill="#ff6b9d" d="M40 63h11v4h11v-4h11v5h2v4h-5v5h-5v4h-5v4h-7v-4h-5v-4h-5v-5h-5v-4h2z" />
    <path fill="#ffd0df" d="M43 65h6v4h-6zM41 69h4v4h-4z" />
    <path fill={celebration ? '#7bd8b5' : '#f2ac85'} d="M29 66h10v5H29zM74 66h10v5H74z" />
  </svg>
}

function PixelEnvelope({ open }: { open: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 100 72" shapeRendering="crispEdges" className="h-auto w-[152px] max-w-[65%] sm:w-[190px]">
    <path d="M6 61h88v5H6zM16 66h68v3H16z" fill="#191123" />
    {open && <><path d="M10 25h8v-5h8v-5h8v-5h8V5h16v5h8v5h8v5h8v5h8v30H10z" fill="#ff6b9d" /><path d="M25 15h50v31H25z" fill="#fff4e0" /><path d="M40 25h8v4h4v-4h8v11h-5v5H45v-5h-5z" fill="#ff6b9d" /></>}
    <path d="M9 28h82v33H9z" fill="#161021" />
    <path d="M13 31h74v26H13z" fill="#f9adca" />
    <path d="M13 53h8v-5h8v-5h8v5h-8v5h-8v4h-8zM87 53h-8v-5h-8v-5h-8v5h8v5h8v4h8z" fill="#c86791" />
    {!open && <><path d="M13 31h74v4h-8v4h-8v4h-8v4h-8v4H45v-4h-8v-4h-8v-4h-8v-4h-8z" fill="#ffe2eb" /><path d="M40 39h8v3h4v-3h8v10h-4v4h-4v4h-4v-4h-4v-4h-4z" fill="#b73669" /></>}
  </svg>
}

function Action({ children, onClick, type = 'button', secondary = false, className = '', disabled = false, label }: {
  children: ReactNode; onClick?: () => void; type?: 'button' | 'submit'; secondary?: boolean; className?: string; disabled?: boolean; label?: string
}) {
  return <button type={type} onClick={onClick} disabled={disabled} aria-label={label} className={`inline-flex min-h-11 items-center justify-center gap-2 border-2 px-4 py-2 text-sm font-bold transition-[translate] duration-(--motion-fast) ease-[steps(2,end)] enabled:active:translate-y-[2px] enabled:active:shadow-none disabled:cursor-not-allowed disabled:border-wire disabled:bg-pane disabled:text-lavender disabled:shadow-none motion-reduce:transform-none motion-reduce:translate-none ${secondary ? 'border-wire bg-ink text-cream enabled:hover:border-pink' : 'border-pink bg-pink text-night shadow-[3px_3px_0_#100c17] enabled:hover:border-[#ff9ebe] enabled:hover:bg-[#ff9ebe]'} ${className}`}>{children}</button>
}

const dotPositions = [[10,28],[20,60],[32,13],[40,76],[58,17],[62,63],[77,23],[86,53],[71,72],[13,76],[89,14],[24,45],[80,80]]
function Art({ stage, open, theme, burst, mood, onHeart }: { stage: number; open: boolean; theme: string; burst: number; mood: CatMood; onHeart: () => void }) {
  const compact = stage === 1
  return <div className={`relative isolate flex flex-col items-center justify-center overflow-hidden border-b-2 border-wire bg-[#251b35] px-4 md:min-h-[340px] md:border-r-2 md:border-b-0 ${compact ? 'min-h-[112px] py-1 md:py-6' : 'min-h-[240px] py-6 sm:min-h-[340px]'}`}>
    <svg className="pointer-events-none absolute inset-0 h-full w-full text-wire" aria-hidden="true" shapeRendering="crispEdges"><defs><pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="1" height="1" x="7" y="7" fill="currentColor" /></pattern></defs><rect width="100%" height="100%" fill="url(#dots)" /></svg>
    <div aria-hidden="true" className="pointer-events-none absolute inset-[12px] border border-wire/50">
      {['top-0 left-0 border-t-2 border-l-2', 'top-0 right-0 border-t-2 border-r-2', 'bottom-0 left-0 border-b-2 border-l-2', 'bottom-0 right-0 border-b-2 border-r-2'].map(c => <span key={c} className={`absolute size-3 border-lavender ${c}`} />)}
    </div>
    <span className="absolute top-[19px] left-6 bg-[#251b35] px-1 font-pixel text-base tracking-[0.12em] text-lavender" lang="en">SPRITE / {stage === 2 ? '02' : '01'}</span>
    {dotPositions.map(([x, y], i) => <span aria-hidden="true" key={x} style={{ left: `${x}%`, top: `${y}%` }} className={`absolute -z-0 ${i % 3 === 0 ? 'text-mint' : 'text-pink'}`}>{i % 3 === 0 ? <Icon name="star" className="size-3" /> : <span className="block size-[3px] bg-current" />}</span>)}
    <div className={`relative flex w-full justify-center ${compact ? 'py-0 md:pt-5 md:pb-4' : 'pt-5 pb-4'}`}>
      {stage === 2 ? <PixelEnvelope open={open} /> : <PixelCat celebration={Boolean(theme) || mood === 'happy'} mood={mood} compact={compact} />}
      <Icon name="heart" className="absolute top-[22%] left-[20%] size-4 text-pink sm:left-[22%]" />
      <Icon name="star" className="absolute top-[7%] right-[22%] size-5 text-mint" />
      {burst > 0 && <div key={burst} className="pointer-events-none absolute top-1/2 left-1/2" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <span key={i} style={{ '--dx': `${Math.cos(i * 2.4) * (50 + (i % 5) * 13)}px`, '--dy': `${Math.sin(i * 2.4) * 85}px`, animationDelay: `${i % 3 * 22}ms` } as CSSProperties} className={`absolute size-2 animate-confetti motion-reduce:hidden ${i % 2 ? 'bg-pink' : 'bg-mint'}`} />)}</div>}
    </div>
    {stage === 3 ? <button type="button" onClick={onHeart} aria-label="แตะหัวใจ" className="absolute right-[18px] bottom-[17px] grid size-11 place-items-center border border-wire bg-ink text-pink hover:border-pink active:translate-y-0.5"><Icon name="heart" /></button> : null}
    <span lang="en" className="absolute bottom-[18px] left-6 bg-[#251b35] px-1 font-pixel text-base tracking-[0.10em] text-lavender">{stage === 2 ? 'LOVE_LETTER.MSG' : 'LOVE_CAT.EXE'}</span>
  </div>
}

const keypad = ['1', '2', '3', '4', '5', '6', '7', '8', '9', null, '0', 'delete']
function Passcode({ code, tries, unlocked, error, update, onSubmit }: {
  code: string; tries: number; unlocked: boolean; error: string; update: (value: string) => void; onSubmit: (event: FormEvent) => void
}) {
  const wrong = Boolean(error)
  return <>
    <p className="mt-1 text-sm leading-relaxed text-lavender sm:text-base">ตัวเลข 6 หลัก ในแบบ <span className="font-pixel text-xl text-mint" lang="en">DDMMYY</span> นะ</p>
    <form className="mt-2 flex flex-col gap-2" onSubmit={onSubmit}>
      <div className="relative rounded-none focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-mint">
        <input aria-label="รหัสของเรา" aria-invalid={wrong} aria-describedby="pin-help" className="absolute inset-0 z-10 size-full cursor-text opacity-0" type="password" inputMode="none" autoComplete="off" value={code} readOnly={unlocked} onChange={e => update(e.target.value)} />
        <div key={tries} aria-hidden="true" className={`grid grid-cols-6 gap-2 ${wrong ? 'animate-pin-shake motion-reduce:animate-none' : ''}`}>
          {Array.from({ length: 6 }, (_, i) => <span key={i} className={`grid min-h-11 min-w-0 place-items-center border-2 bg-night ${unlocked ? 'border-mint' : wrong ? 'border-pink' : i === code.length ? 'border-mint' : 'border-wire'}`}>
            <span className={`block ${i < code.length ? `size-2.5 ${unlocked ? 'bg-mint' : 'bg-pink'}` : 'h-0.5 w-2.5 bg-lavender'}`} />
          </span>)}
        </div>
      </div>
      <div id="pin-help" aria-live="polite" className="min-h-5 text-sm leading-relaxed">
        {unlocked ? <p className="text-mint">รหัสถูกแล้ว! กำลังเปิดจดหมาย…</p> : <>
          {wrong && <p className="text-pink">{error}</p>}
          {tries >= 3 ? <p className="text-mint">ใบ้ให้นิดนึง: {hasCode ? personal.passcodeHint : 'รหัสทดลองคือ 000000'}</p>
            : !hasCode && !wrong ? <p className="text-lavender">รหัสทดลอง: <span className="text-mint">000000</span></p> : null}
        </>}
      </div>
      <div role="group" aria-label="แป้นตัวเลข" className="grid grid-cols-3 gap-1.5">
        {keypad.map((key, i) => key === null ? <span key={i} aria-hidden="true" /> : key === 'delete'
          ? <Action key={key} label="ลบตัวเลขล่าสุด" secondary disabled={unlocked || !code.length} onClick={() => update(code.slice(0, -1))}><Icon name="erase" className="size-5" /> ลบ</Action>
          : <Action key={key} secondary disabled={unlocked || code.length === 6} onClick={() => update(code + key)} className="py-0 font-pixel text-[30px] leading-none font-normal">{key}</Action>)}
      </div>
      <Action type="submit" disabled={code.length !== 6 || unlocked} className="mt-1 w-full"><Icon name="lock" /> {unlocked ? 'ปลดล็อกแล้ว' : 'ปลดล็อก'} <Icon name="arrow" /></Action>
    </form>
  </>
}

const graphemes = Array.from(new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(personal.message), part => part.segment)

export default function App() {
  const [stage, setStage] = useState(0)
  const [boot, setBoot] = useState(0)
  const [prefs, setPrefs] = useState(readPrefs)
  const [saveError, setSaveError] = useState(false)
  const [code, setCode] = useState('')
  const [tries, setTries] = useState(0)
  const [error, setError] = useState('')
  const [unlocked, setUnlocked] = useState(false)
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState(0)
  const [burst, setBurst] = useState(0)
  const [taps, setTaps] = useState(0)
  const [today, setToday] = useState(bkkDate)
  const [preview, setPreview] = useState('')
  const [draft, setDraft] = useState(today)
  const [status, setStatus] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const secretDialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const effectiveDate = preview || today
  const now = dateMs(effectiveDate)
  const together = dateMs(personal.togetherSince)
  const days = Number.isFinite(together) && now >= together ? Math.floor((now - together) / dayMs) : null
  const progress = Math.max(0, Math.min(100, Math.floor((now - yearStart + dayMs) / (yearEnd - yearStart) * 100)))
  const dayIndex = Math.floor((now - yearStart) / dayMs)
  const reasons = personal.dailyReasons.filter(reason => reason.trim())
  const reason = reasons.length ? reasons[((dayIndex % reasons.length) + reasons.length) % reasons.length] : '[LOVE REASON]'
  const onOccasion = (date: string) => Number.isFinite(dateMs(date)) && now >= dateMs(date) && date.slice(5) === effectiveDate.slice(5)
  const theme = [onOccasion(personal.birthday) && 'วันเกิด', onOccasion(personal.anniversary) && 'วันครบรอบ'].filter(Boolean).join('และ')
  const recap = effectiveDate === '2027-12-31'
  const stamp = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' }).format(now).toUpperCase()

  function go(next: number) {
    setStage(next)
  }
  useEffect(() => {
    const timer = window.setInterval(() => setToday(bkkDate()), 15_000)
    const refresh = () => setToday(bkkDate())
    window.addEventListener('focus', refresh)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(prefs))
      setSaveError(false)
    } catch { setSaveError(true) }
  }, [prefs])
  useEffect(() => {
    if (stage !== 0) return
    const start = performance.now()
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - start
      const value = Math.min(100, Math.floor((elapsed + 1) / (bootDuration / 20)) * 5)
      setBoot(value)
    }, bootDuration / 20)
    return () => window.clearInterval(timer)
  }, [stage])
  useEffect(() => {
    if (stage !== 0 || boot !== 100) return
    const timer = window.setTimeout(() => go(1), 100)
    return () => window.clearTimeout(timer)
  }, [stage, boot])
  useEffect(() => {
    if (stage !== 1 || !unlocked) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(() => go(2), reduced ? 0 : 400)
    return () => window.clearTimeout(timer)
  }, [stage, unlocked])
  useEffect(() => {
    if (stage !== 0 && !dialog.current?.open) {
      window.scrollTo(0, 0)
      title.current?.focus({ preventScroll: true })
    }
  }, [stage])
  useEffect(() => {
    if (!open || typed >= graphemes.length) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTyped(graphemes.length)
      return
    }
    const timer = window.setTimeout(() => setTyped(value => value + 1), 42)
    return () => window.clearTimeout(timer)
  }, [open, typed])

  function changeCode(value: string) {
    if (unlocked) return
    setCode(value.replace(/[๐-๙]/g, n => String(n.charCodeAt(0) - 0x0e50)).replace(/\D/g, '').slice(0, 6))
    setError('')
  }
  function unlock(event: FormEvent) {
    event.preventDefault()
    if (unlocked || code.length !== 6) return
    if (code !== (hasCode ? personal.passcode : demoCode)) {
      setTries(value => value + 1)
      setCode('')
      setError('รหัสยังไม่ตรง ลองอีกทีนะ')
      if (event.currentTarget instanceof HTMLFormElement) event.currentTarget.querySelector('input')?.focus({ preventScroll: true })
      return
    }
    if (prefs.sound) chime()
    setError('')
    setUnlocked(true)
  }
  function unseal() {
    if (prefs.sound) chime()
    setTyped(prefs.opened ? graphemes.length : 0)
    setOpen(true)
    setBurst(value => value + 1)
    setPrefs(value => ({ ...value, opened: true }))
  }
  function tapHeart() {
    if (taps === 6) {
      setTaps(0)
      if (prefs.sound) chime()
      setBurst(value => value + 1)
      secretDialog.current?.showModal()
    } else setTaps(taps + 1)
  }
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, ...prefs }, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `our-2027-${today}.json`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus('ดาวน์โหลดไฟล์สำรองแล้ว')
  }
  async function restore(file?: File) {
    if (!file) return
    try {
      if (file.size > 4096) throw new Error()
      const data = JSON.parse(await file.text())
      if (data?.version !== 1 || typeof data.sound !== 'boolean' || typeof data.opened !== 'boolean') throw new Error()
      setPrefs({ sound: data.sound, opened: data.opened })
      setStatus('กู้คืนการตั้งค่าแล้ว')
    } catch { setStatus('อ่านไฟล์นี้ไม่ได้ ลองเลือกไฟล์สำรองของ OUR 2027 นะ') }
  }

  const section = ['SYSTEM BOOT', 'PRIVATE ACCESS', 'INCOMING LETTER', 'HOME BASE'][stage]
  const label = ['กำลังเปิดระบบ...', 'ใส่รหัสของเราหน่อย', open ? `ถึง ${personal.partner}` : 'มีจดหมายถึงเธอ', `สวัสดี ${personal.partner}`][stage]
  return (
    <main className={`mx-auto flex min-h-svh w-full max-w-[1088px] flex-col px-4 sm:px-8 sm:pt-7 sm:pb-4 lg:pt-9 ${stage === 1 ? 'pt-4 pb-2.5' : 'pt-5 pb-4'}`}>
      <header className="flex items-center justify-between gap-3 border-b border-wire pb-4 sm:pb-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center border-2 border-pink bg-pink text-night shadow-[3px_3px_0_#573853]"><Icon name="heart" className="size-5" /></span>
          <div className="min-w-0" lang="en"><h1 className="font-pixel text-[32px] leading-[0.82] tracking-wide sm:text-[38px]">OUR<span className="text-pink"> 2027</span></h1><p className="mt-1 font-pixel text-[17px] leading-none tracking-wider text-lavender sm:text-lg">A LITTLE WORLD FOR TWO</p></div>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span lang="en" className="hidden items-center gap-2 font-pixel text-lg tracking-wide text-mint sm:flex"><span className="size-2 bg-mint" /> BKK / UTC+7</span>
          <button type="button" aria-label="เสียงเอฟเฟกต์" aria-pressed={prefs.sound} onClick={() => { if (!prefs.sound) chime(); setPrefs({ ...prefs, sound: !prefs.sound }) }} className="grid size-11 place-items-center border-2 border-wire bg-ink text-lavender hover:border-pink active:translate-y-0.5 aria-pressed:text-mint"><Icon name={prefs.sound ? 'sound' : 'mute'} /></button>
        </div>
      </header>

      <div lang="en" className={`mb-2 flex flex-wrap items-center justify-between gap-x-2 font-pixel text-base tracking-[0.08em] text-lavender sm:mt-8 sm:mb-3 sm:text-xl ${stage === 1 ? 'mt-3' : 'mt-5'}`}>
        <span className="flex items-center gap-2"><Icon name="terminal" className="text-pink" /> LOVE_OS <span>/</span> PERSONAL TERMINAL</span>
        <span className="text-mint">STAGE 0{stage + 1}/04</span>
      </div>

      <section className="border-2 border-wire bg-ink shadow-[5px_5px_0_#100c17] sm:shadow-[8px_8px_0_#100c17]">
        <div className="flex min-h-10 items-center justify-between gap-2 border-b-2 border-wire bg-pane px-3 sm:px-4" lang="en">
          <div className="flex items-center gap-3">
            <div aria-hidden="true" className="flex gap-1.5"><span className="size-2.5 bg-pink" /><span className="size-2.5 bg-[#f6c893]" /><span className="size-2.5 bg-mint" /></div>
            <span className="font-pixel text-lg tracking-wider text-cream sm:text-xl">love_os.terminal</span>
          </div>
          <span className="font-pixel text-base text-lavender sm:text-lg">[ v.2027 ]</span>
        </div>
        <div className={`relative isolate grid md:grid-cols-[0.95fr_1.05fr] ${theme && stage === 3 ? 'border-t-2 border-pink' : ''}`}>
          {stage !== 0 && <div key={stage} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 origin-right animate-pixel-wipe border-l-8 border-mint bg-pane motion-reduce:hidden" />}
          <Art stage={stage} open={open} theme={theme} burst={burst} mood={stage === 1 ? unlocked ? 'happy' : error ? 'worried' : 'idle' : 'idle'} onHeart={tapHeart} />
          <div className="flex min-w-0 flex-col justify-center p-4 sm:p-7 lg:p-9">
            <div lang="en" className="mb-2 flex items-center gap-2 font-pixel text-lg tracking-[0.12em] text-pink sm:text-xl"><span className="text-mint">&gt;</span> {section}<span aria-hidden="true" className="h-3 w-2 animate-cursor bg-pink" /></div>
            <h2 ref={title} tabIndex={-1} className="text-[28px] leading-tight font-bold wrap-break-word sm:text-[36px]">{label}</h2>

            {stage === 0 && <>
              <p className="mt-2 text-sm leading-relaxed text-lavender sm:text-base">กำลังเตรียมพื้นที่เล็ก ๆ ของเราให้พร้อมนะ</p>
              <div lang="en" className="mt-5 border border-wire bg-night px-3 py-2.5 font-pixel text-lg leading-tight sm:mt-6 sm:text-xl">
                {['wake up love_cat', 'sync bangkok clock', 'load our little world'].map((line, i) => <div className="flex items-center justify-between gap-2" key={line}><span><span className="text-pink">$</span> {line}</span><span className={boot >= i * 30 + 5 ? 'text-mint' : 'text-lavender'}>{boot >= i * 30 + 5 ? '[ OK ]' : '[ .. ]'}</span></div>)}
              </div>
              <div className="mt-4 flex items-center gap-3"><div role="progressbar" aria-label="ความคืบหน้าการเปิดระบบ" aria-valuenow={boot} className="flex h-4 flex-1 gap-1 border border-wire bg-night p-[3px]">{Array.from({ length: 20 }, (_, i) => <span key={i} className={`flex-1 ${i * 5 < boot ? 'bg-mint' : 'bg-pane'}`} />)}</div><span className="w-9 text-right font-pixel text-xl text-mint">{boot}%</span></div>
              <Action secondary onClick={() => go(1)} className="mt-4 self-start">ข้ามการโหลด <Icon name="arrow" /></Action>
            </>}

            {stage === 1 && <Passcode code={code} tries={tries} unlocked={unlocked} error={error} update={changeCode} onSubmit={unlock} />}

            {stage === 2 && (!open ? <>
              <p className="mt-2 text-sm text-lavender sm:text-base">จาก {personal.sender} ถึง {personal.partner}</p>
              <p className="mt-4 text-sm text-cream sm:text-base">ค่อย ๆ เปิดอ่านได้เลยนะ</p>
              <Action onClick={unseal} className="mt-5 self-start"><Icon name="mail" /> เปิดซองจดหมาย</Action>
            </> : <>
              <div className="mt-4 max-h-72 min-h-24 overflow-auto border border-wire bg-night p-3 text-base leading-relaxed wrap-break-word sm:p-4" tabIndex={0} aria-label="ข้อความในจดหมาย">
                <span className="sr-only">{personal.message}</span>
                <p aria-hidden="true" className="whitespace-pre-wrap">{graphemes.slice(0, typed).join('')}{typed < graphemes.length && <span className="ml-1 inline-block h-3 w-2 animate-cursor bg-pink" />}</p>
              </div>
              <p className="mt-2 text-sm text-lavender">จาก {personal.sender}</p>
              {typed < graphemes.length ? <Action secondary onClick={() => setTyped(graphemes.length)} className="mt-4 self-start">อ่านทั้งหมดเลย</Action> : <Action onClick={() => go(3)} className="mt-4 self-start">ไปบ้านของเรา <Icon name="arrow" /></Action>}
            </>)}

            {stage === 3 && <>
              <p className="mt-1 text-sm text-lavender sm:text-base">ยินดีต้อนรับกลับมาที่มุมเล็ก ๆ ของเรานะ</p>
              {theme && <p className="mt-3 flex items-center gap-2 border border-pink bg-night p-2 text-sm text-pink"><Icon name="star" /> สุขสันต์{theme}นะ!</p>}
              <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3">
                <div className="min-w-0 border border-wire bg-night p-2.5"><p className="text-sm text-lavender">อยู่ด้วยกันมา</p><p className="font-pixel text-3xl leading-tight text-pink">{days ?? '—'} <span className="font-sans text-sm text-cream">วัน</span></p>{days === null && <p className="text-sm text-lavender">{Number.isFinite(together) ? 'ยังไม่ถึงวันเริ่มต้น' : 'ยังไม่ได้ตั้งวันที่'}</p>}</div>
                <div className="min-w-0 border border-wire bg-night p-2.5"><p className="text-sm text-lavender">ปี 2027 ของเรา</p><p className="font-pixel text-3xl leading-tight text-mint">{progress}%</p><div role="progressbar" aria-label="ความคืบหน้าปี 2027" aria-valuenow={progress} className="mt-1 h-2 border border-wire bg-pane"><div className="h-full bg-mint" style={{ width: `${progress}%` }} /></div></div>
              </div>
              <div className="mt-3 border-l-2 border-pink bg-pane p-3"><p className="flex items-center gap-2 text-sm font-semibold text-pink"><Icon name="heart" /> เหตุผลที่รักเธอวันนี้</p><p className="mt-1 text-sm wrap-break-word text-cream">{reason}</p></div>
              {recap && <div className="mt-3 border border-mint bg-night p-3 text-sm"><p className="font-bold text-mint">ส่งท้ายปี 2027 ของเรา</p><p className="mt-1">เดินทางมาถึงวันสุดท้ายของปีแล้วนะ {days !== null && `เราอยู่ด้วยกันมา ${days} วันแล้ว`}</p></div>}
            </>}
          </div>
        </div>
      </section>

      {stage === 3 && <section className="mt-5 border border-wire bg-ink p-4 sm:p-5" aria-labelledby="menu-title">
        <h2 id="menu-title" className="text-xl font-bold">เมนูของเรา</h2>
        <p className="mt-1 text-sm text-lavender">เมนูเหล่านี้ยังไม่เปิดในรอบนี้นะ</p>
        <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{menu.map(([name, icon]) => <li key={name}><button disabled className="flex min-h-11 w-full cursor-not-allowed items-center gap-2 border border-wire bg-night px-3 py-2 text-left text-sm text-lavender"><Icon name={icon} />{name}<Icon name="lock" className="ml-auto" /></button></li>)}</ul>
      </section>}

      <footer className={`flex flex-wrap items-center justify-between gap-x-3 border-t border-wire pt-1 text-lavender sm:mt-7 ${stage === 1 ? 'mt-2' : 'mt-5'}`}>
        <div className="flex min-h-11 flex-wrap items-center gap-x-2 font-pixel text-lg" lang="en"><Icon name="clock" className="text-mint" /><span>{stamp} ICT</span><span>/</span><span className="text-mint">{preview ? 'PREVIEW' : 'BANGKOK'}</span></div>
        <button type="button" onClick={() => { setDraft(effectiveDate); setStatus(''); dialog.current?.showModal() }} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-lavender hover:text-pink"><Icon name="terminal" /> โหมดทดลอง <span aria-hidden="true">↗</span></button>
        {saveError && <p role="status" className="w-full text-sm text-pink">บันทึกในเบราว์เซอร์ไม่ได้ แต่ยังดาวน์โหลดไฟล์สำรองได้</p>}
      </footer>

      <dialog ref={dialog} aria-labelledby="preview-title" className="fixed inset-0 m-auto max-h-[85svh] w-[calc(100%-32px)] max-w-[456px] overflow-auto border-2 border-wire bg-ink p-5 text-cream shadow-[6px_6px_0_#100c17] backdrop:bg-night/85">
        <h2 id="preview-title" className="text-2xl font-bold">โหมดทดลอง</h2>
        <p className="mt-2 text-sm text-lavender">ลองเลือกวันที่เพื่อดูหน้าเว็บตามเวลาไทย วันที่ทดลองจะไม่ถูกบันทึกข้ามการเปิดเว็บ</p>
        {!hasCode && <p className="mt-2 text-sm text-mint">รหัสเข้าหน้าเว็บสำหรับทดลอง: 000000</p>}
        <form onSubmit={e => { e.preventDefault(); if (Number.isFinite(dateMs(draft))) { setPreview(draft); dialog.current?.close() } }} className="mt-4 grid gap-2">
          <label htmlFor="preview-date" className="text-sm font-semibold">วันที่อยากลอง</label>
          <input autoFocus required id="preview-date" type="date" min="0001-01-01" max="9999-12-31" value={draft} onChange={e => setDraft(e.target.value)} className="min-h-11 w-full min-w-0 border border-wire bg-night px-2 text-cream" />
          <div className="mt-1 flex flex-wrap gap-2"><Action type="submit">ใช้วันที่นี้</Action><Action secondary onClick={() => { setPreview(''); dialog.current?.close() }}>กลับไปใช้วันจริง</Action></div>
        </form>
        <div className="mt-5 border-t border-wire pt-4">
          <h3 className="font-bold">ไฟล์สำรอง</h3>
          <p className="mt-1 text-sm text-lavender">เก็บแค่การตั้งค่าเสียงและสถานะเปิดจดหมายบนเบราว์เซอร์นี้ ไม่รวมรหัสหรือจดหมาย</p>
          <div className="mt-3 flex flex-wrap gap-2"><Action secondary onClick={download}>ดาวน์โหลด</Action><label className="relative inline-flex min-h-11 cursor-pointer items-center border-2 border-wire px-4 text-sm font-bold hover:border-pink focus-within:outline-2 focus-within:outline-offset-2"><input type="file" accept=".json,application/json" aria-label="นำเข้าไฟล์สำรอง" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" onChange={e => { void restore(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} />นำเข้าไฟล์</label></div>
          {status && <p role="status" className="mt-2 text-sm text-mint">{status}</p>}
        </div>
        <form method="dialog" className="mt-4"><Action secondary type="submit">ปิด</Action></form>
      </dialog>
      <dialog ref={secretDialog} aria-labelledby="secret-title" className="fixed inset-0 m-auto max-h-[85svh] w-[calc(100%-32px)] max-w-sm overflow-auto border-2 border-pink bg-ink p-5 text-cream shadow-[6px_6px_0_#100c17] backdrop:bg-night/85">
        <h2 id="secret-title" className="flex items-center gap-2 text-xl font-bold text-pink"><Icon name="heart" /> เจอข้อความลับแล้ว!</h2>
        <p className="mt-3 whitespace-pre-wrap wrap-break-word">{personal.secretNote}</p>
        <form method="dialog" className="mt-4"><Action type="submit">ปิดข้อความ</Action></form>
      </dialog>
    </main>
  )
}
