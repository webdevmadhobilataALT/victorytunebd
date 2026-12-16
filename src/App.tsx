import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { motion, MotionConfig, useReducedMotion } from 'motion/react'
import { countCorrect, historyNotes, limit, loadQuiz, questionCount, quizTitle, recordAnswer, type Question, type Quiz } from './game'
import { bindTimedClip, type ClipStatus } from './timedClip'

const paths: Record<string, string> = {
  activity: 'M2 12h4l3-8 5 16 3-8h5',
  wave: 'M3 10v4m4-7v10m5-14v18m5-14v10m4-7v4',
  music: 'M9 18V5l12-2v13M9 9l12-2M9 18c0 1.1-1.34 2-3 2s-3-.9-3-2 1.34-2 3-2 3 .9 3 2Zm12-2c0 1.1-1.34 2-3 2s-3-.9-3-2 1.34-2 3-2 3 .9 3 2Z',
  flag: 'M5 22V3m0 1c5-4 9 4 15 0v11c-6 4-10-4-15 0',
  spark: 'M12 2c.4 6.4 3.6 9.6 10 10-6.4.4-9.6 3.6-10 10-.4-6.4-3.6-9.6-10-10C8.4 11.6 11.6 8.4 12 2Z',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  down: 'M12 4v15m-6-6 6 6 6-6',
  chevron: 'm6 9 6 6 6-6',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20m-10-10a16 16 0 0 1 0 20m0-20a16 16 0 0 0 0 20',
  headphones: 'M3 14v-3a9 9 0 0 1 18 0v3M3 13h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Zm18 0h-3a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-5Z',
  play: 'M8 5v14l12-7Z',
  pause: 'M9 5v14m6-14v14',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v5m0-8v.1',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  trophy: 'M7 3h10v7a5 5 0 0 1-10 0V3ZM7 5H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 4v5m-5 1h10',
  replay: 'M3 11a9 9 0 1 1 2.6 7.4M3 5v6h6',
  volume: 'M3 9h4l5-4v14l-5-4H3Zm13 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12',
  muted: 'M3 9h4l5-4v14l-5-4H3Zm13 0 6 6m0-6-6 6',
  check: 'm4 12 5 5L20 6',
  close: 'm6 6 12 12M6 18 18 6',
  menu: 'M3 6h18M3 12h18M3 18h18',
  share: 'M12 16V3M7 8l5-5 5 5M5 13H3v8h18v-8h-2',
}

function Icon({ name, size = 20, className = '' }: { name: string; size?: number; className?: string }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}><path d={paths[name]} /></svg>
}

const shell = 'mx-auto w-full max-w-[1280px] px-5 sm:px-9 xl:px-12'
const action = 'inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full px-5 text-sm font-extrabold transition-[transform,filter] hover:brightness-125 active:scale-[.98] disabled:cursor-default disabled:hover:brightness-100'
const red = `${action} border border-[#ff6678] bg-[linear-gradient(166deg,#e32243,#ac0928_65%,#77071e)] text-white shadow-[inset_0_1px_0_#ffb1be88,0_7px_18px_#e51d3e52]`
const light = `${action} levitate text-ink`
const dark = `${action} border border-[#5fe6a7] bg-[linear-gradient(160deg,#176c48,#0c402e_55%,#08281e)] text-white shadow-[inset_0_1px_0_#bcffe259,0_7px_18px_#19d78e26]`
const eyebrow = 'text-sm font-extrabold'
const panel = 'levitate rounded-[1.5rem]'
const digits = (value: number | string) => String(value).replace(/[0-9]/g, (digit) => '০১২৩৪৫৬৭৮৯'[Number(digit)])
const accuracy = (score: number) => Math.round(score * 100 / questionCount)

function Logo({ tagline = false }: { tagline?: boolean }) {
  return <a href="#home" aria-label="ভিক্টরি টিউন বিডি — প্রচ্ছদ" className="inline-flex min-h-11 shrink-0 items-center gap-2.5 text-ink">
    <span className="grid size-10 place-items-center rounded-xl bg-[#0b2d22] text-mint shadow-[inset_0_1px_0_#7aff9f36,0_0_16px_#1ff29432]"><Icon name="wave" size={25} /></span>
    <span><span className="block text-xl leading-tight font-bold sm:text-2xl">ভিক্টরি টিউন<span className="ml-1.5 text-[#ff6f83]">বিডি</span></span>{tagline && <span className="block text-sm text-muted">সুর শোনো, গান চেনো</span>}</span>
  </a>
}

function Ribbons({ compact = false }: { compact?: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 1200 650" preserveAspectRatio="none" className={`pointer-events-none absolute inset-0 -z-10 h-full w-full ${compact ? 'opacity-45' : 'opacity-65'}`}>
    <g fill="none" strokeWidth="1">
      {Array.from({ length: 15 }, (_, i) => <g key={i} opacity={.12 + i * .023}>
        <path stroke="#25de87" d={`M-70 ${145 + i * 8} C 215 ${115 + i * 13} 235 ${570 - i * 13} 580 ${385 - i * 4} S 985 ${-130 + i * 15} 1300 ${-32 + i * 8}`} />
        <path stroke="#f2646c" d={`M-75 ${455 - i * 11} C 140 ${215 + i * 5} 280 ${565 - i * 7} 566 ${610 - i * 9} S 1070 ${497 + i * 6} 1260 ${300 + i * 7}`} />
      </g>)}
    </g>
    <g fill="#83ffc1">{[ [70, 175], [107, 503], [970, 460], [1115, 254], [1012, 92], [232, 558], [409, 515], [780, 554], [1170, 172], [65, 360] ].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 2.2 : 1.2} opacity={.3 + (i % 4) * .16} />)}</g>
  </svg>
}

function HeroArt() {
  return <div className="relative isolate mx-auto w-full max-w-[566px] animate-hovercraft" aria-hidden="true">
    <div className="absolute inset-[9%] -z-10 animate-halo rounded-full bg-[radial-gradient(ellipse,#146348_0%,transparent_69%)]" />
    <svg viewBox="0 0 570 470" className="block w-full overflow-visible">
      <defs>
        <linearGradient id="record" x2=".86" y2="1"><stop stopColor="#fa5260"/><stop offset=".46" stopColor="#dc2443"/><stop offset="1" stopColor="#850c2a"/></linearGradient>
        <linearGradient id="band" x1="0" x2="0.8" y1="0" y2="1"><stop stopColor="#56726b"/><stop offset=".22" stopColor="#293834"/><stop offset=".55" stopColor="#111b19"/><stop offset="1" stopColor="#293b36"/></linearGradient>
        <linearGradient id="cups" x1="0" x2="1" y1="0" y2=".7"><stop stopColor="#536761"/><stop offset=".23" stopColor="#293936"/><stop offset=".68" stopColor="#14201e"/><stop offset="1" stopColor="#080f0e"/></linearGradient>
        <linearGradient id="pad" x1="0" x2="1" y1="0" y2="0"><stop stopColor="#142320"/><stop offset="1" stopColor="#34443f"/></linearGradient>
        <linearGradient id="wave-gradient"><stop stopColor="#36dc98" stopOpacity="0"/><stop offset=".26" stopColor="#51d9a1"/><stop offset=".7" stopColor="#91edba"/><stop offset="1" stopColor="#36dc98" stopOpacity="0"/></linearGradient>
        <radialGradient id="record-light"><stop stopColor="#ff7777" stopOpacity=".33"/><stop offset="1" stopColor="#f8646b" stopOpacity="0"/></radialGradient>
        <filter id="headphone-shadow" x="-.35" y="-.35" width="1.7" height="1.85"><feDropShadow dx="7" dy="19" stdDeviation="15" floodColor="#060806" floodOpacity=".62"/></filter>
        <filter id="disc-glow" x="-.45" y="-.45" width="1.9" height="1.9"><feDropShadow dx="0" dy="0" stdDeviation="23" floodColor="#e42a48" floodOpacity=".26"/></filter>
        <pattern id="vinyl-dots" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".54" fill="#ffd7ce" opacity=".2"/></pattern>
      </defs>
      <g fill="none" stroke="#8bdbb3">
        {[173, 189, 210].map((r, i) => <circle key={r} cx="295" cy="230" r={r} opacity={.26 - .045 * i} strokeDasharray={i === 2 ? '2 7' : undefined}/>)}
        <path d="M295 11v438M72 230h446M130 65l330 330M130 395 460 65" opacity=".12" />
      </g>
      <g stroke="url(#wave-gradient)" strokeWidth="2" strokeLinecap="round">
        {Array.from({ length: 92 }, (_, i) => {
          const x = 4 + i * 6.15
          const envelope = 10 + 57 * Math.exp(-(((i - 18) / 9) ** 2)) + 71 * Math.exp(-(((i - 76) / 9) ** 2))
          const height = envelope * (.18 + .82 * Math.abs(Math.sin(i * 1.81)))
          return <line key={i} x1={x} x2={x} y1={242 - height / 2} y2={242 + height / 2} style={{ animationDelay: `${-(i % 11) * 122}ms` }} className="origin-center animate-signal [transform-box:fill-box]" />
        })}
      </g>
      <circle cx="295" cy="230" r="158" fill="url(#record)" filter="url(#disc-glow)" stroke="#fb6270" strokeWidth="1.2"/>
      <circle cx="295" cy="230" r="156" fill="url(#vinyl-dots)"/>
      <circle cx="264" cy="178" r="118" fill="url(#record-light)"/>
      <g fill="none" stroke="#ffd2ce">
        {Array.from({ length: 30 }, (_, i) => <circle key={i} cx="295" cy="230" r={44 + i * 3.65} opacity={i % 4 === 0 ? .3 : .14} strokeWidth={.7}/>)}
        <circle cx="295" cy="230" r="38" opacity=".39"/>
        <circle cx="295" cy="230" r="13" opacity=".58"/>
      </g>
      <circle cx="295" cy="230" r="3.5" fill="#601023" stroke="#f88188"/>
      <g transform="rotate(-13 292 224)" filter="url(#headphone-shadow)">
        <path d="M191 272v-64c0-65 42-111 102-111s102 46 102 111v64" fill="none" stroke="#0a1312" strokeWidth="28" strokeLinecap="round"/>
        <path d="M192 263v-55c0-65 42-111 101-111s101 46 101 111v55" fill="none" stroke="url(#band)" strokeWidth="24" strokeLinecap="round"/>
        <path d="M185 204c0-70 49-115 108-115 51 0 92 35 104 89" fill="none" stroke="#84988c" strokeOpacity=".57" strokeWidth="1.5"/>
        <path d="M217 157c16-28 45-46 76-46 35 0 62 18 78 47" fill="none" stroke="#080f0e" strokeWidth="10" strokeLinecap="round"/>
        <path d="M223 146c17-20 40-32 70-32 28 0 53 13 68 32" fill="none" stroke="#344944" strokeWidth="1.2"/>
        <path d="M181 225h19m-19 8h19m186-8h19m-19 8h19" stroke="#789189" strokeOpacity=".53" strokeWidth="1.5"/>
        <g transform="rotate(-8 198 281)">
          <rect x="175" y="231" width="58" height="94" rx="23" fill="#0b1513"/>
          <rect x="207" y="237" width="35" height="91" rx="16" fill="url(#pad)" stroke="#3e534c"/>
          <rect x="170" y="239" width="52" height="81" rx="21" fill="url(#cups)" stroke="#52605b"/>
          <rect x="176" y="246" width="34" height="66" rx="16" fill="#152421" stroke="#415750"/>
          <path d="M181 267v22" stroke="#91e0b9" strokeWidth="1.5" opacity=".68"/>
        </g>
        <g transform="rotate(9 382 281)">
          <rect x="350" y="237" width="42" height="91" rx="17" fill="url(#pad)" stroke="#4b5e53"/>
          <rect x="366" y="232" width="56" height="94" rx="22" fill="#0b1513"/>
          <rect x="374" y="239" width="49" height="81" rx="20" fill="url(#cups)" stroke="#56665d"/>
          <rect x="380" y="246" width="36" height="66" rx="17" fill="#152421" stroke="#415750"/>
          <path d="M412 267v22" stroke="#91e0b9" strokeWidth="1.5" opacity=".68"/>
        </g>
      </g>
      <g fill="#a4eec7"><circle cx="451" cy="94" r="3"/><circle cx="116" cy="337" r="2.6"/><circle cx="490" cy="339" r="2"/><circle cx="131" cy="125" r="1.5"/><circle cx="241" cy="35" r="1.5"/><circle cx="68" cy="177" r="1.6"/></g>
      <g stroke="#95dcb7" opacity=".64"><path d="M475 157h12m-6-6v12M104 298h12m-6-6v12M417 403h10m-5-5v10"/></g>
      <path d="M454 381h37l15-15m-379-251h-28l-12 12" stroke="#80c8a3" strokeOpacity=".53" fill="none"/>
    </svg>
    <span className="absolute top-[14%] right-[4%] hidden rounded-md border border-[#6fac8e]/35 bg-[#0b3126]/90 px-2.5 py-1 text-sm text-[#b5dfca] sm:block">বিজয়ের বছর · ১৯৭১</span>
    <span className="absolute bottom-[11%] left-[2%] hidden items-center gap-2 rounded-md border border-[#6fac8e]/35 bg-[#0b3126]/90 px-2.5 py-1.5 text-sm text-[#b5dfca] sm:flex"><Icon name="activity" size={15} /> যন্ত্রসংগীত</span>
  </div>
}

function Home({ onStart }: { onStart: () => void }) {
  return (
    <section className="hot-frame relative isolate mx-auto my-4 w-[calc(100%-1.5rem)] max-w-[1440px] overflow-hidden rounded-[1.65rem] text-white sm:my-6 sm:w-[calc(100%-3rem)] sm:rounded-[2.4rem]">
      <Ribbons/>
      <div className={`${shell} grid items-center gap-2 pt-11 pb-2 sm:pt-14 lg:min-h-[470px] lg:grid-cols-[1.02fr_1fr] lg:pt-4 lg:pb-0`}>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 py-1 lg:pt-6">
          <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-[#a98649]/55 bg-[#f2c66d]/8 px-3 py-[7px] text-sm font-bold text-gold"><span className="size-1.5 rounded-full bg-gold shadow-[0_0_9px_#f2c66d]"/>১৬ ডিসেম্বর <span aria-hidden="true">·</span> বিজয় দিবস</div>
          <h1 lang="bn" className="text-[clamp(2.6rem,6vw,5.2rem)] leading-[1.06] font-bold tracking-[-.035em] text-[#f7fbf6]">শোনো সুর,<br/><span className="text-mint">চিনে নাও বিজয়ের গান</span></h1>
          <p className="mt-4 max-w-[420px] text-base leading-relaxed text-[#bad1c5]">বাংলাদেশের বিজয় দিবস উদ্‌যাপনে সুর শুনে সময় ফুরানোর আগেই গান চিনে নাও।</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button className={`${red} min-h-[51px] px-5.5 shadow-[0_5px_22px_#cf17374d]`} onClick={onStart}><Icon name="play" size={17}/>এখনই খেলো<Icon name="arrow" size={17} className="ml-2"/></button>
            <a className={`${light} min-h-[51px]`} href="#how"><Icon name="info" size={17}/>কীভাবে খেলবে</a>
          </div>
        </motion.div>
        <HeroArt/>
      </div>
      <div className={shell}>
        <div className="flex min-h-[65px] flex-wrap items-center justify-between gap-2 border-t border-[#356051] py-1 font-bold text-[#c2d8cd]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm sm:gap-x-7">
            {[['headphones', 'যন্ত্রসংগীত'], ['music', `${digits(questionCount)}টি প্রশ্ন`], ['clock', `প্রতি প্রশ্নে ${digits(limit)} সেকেন্ড`]].map(([icon, label]) => <span key={label} className="inline-flex items-center gap-2"><Icon name={icon} size={17} className="text-[#8ad6ae]"/>{label}</span>)}
          </div>
        </div>
      </div>
    </section>
  )
}

function PageHeading({ label, title, children }: { label: string; title: string; children?: ReactNode }) {
  return <div className="mb-8 max-w-3xl"><p className={`${eyebrow} mb-3 text-mint`}>{label}</p><h1 className="text-4xl leading-tight font-extrabold tracking-[-.06em] sm:text-6xl">{title}</h1>{children && <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">{children}</p>}</div>
}

const steps = [
  ['headphones', 'মন দিয়ে শোনো', 'প্রশ্নের সঙ্গে গানের যন্ত্রসংগীত বাজবে। সুর শুনে গানটি চেনার চেষ্টা করো।'],
  ['music', 'সঠিক গানটি বেছে নাও', 'চারটি গানের নাম থেকে যে গানটির সুর শুনেছ, সেটি বেছে নাও।'],
  ['clock', 'সময়ের মধ্যে উত্তর দাও', `সুর শুরু হলেই ${digits(limit)} সেকেন্ডের গণনা শুরু হবে। উত্তর দিলে বা সময় ফুরালে সুর থামবে। ফল দেখানোর পর পরের প্রশ্ন নিজে থেকেই আসবে।`],
  ['activity', 'পয়েন্ট জেতো', 'প্রতি সঠিক উত্তরে ১ পয়েন্ট। ভুল হলে বা সময় ফুরালে পয়েন্ট বাড়বে না।'],
  ['trophy', 'সব প্রশ্ন শেষ করো', `শেষে ${digits(questionCount)}-এর মধ্যে তোমার স্কোর আর কত শতাংশ উত্তর ঠিক হয়েছে, দেখে নাও।`],
]

function InfoPage({ about, onStart }: { about: boolean; onStart: () => void }) {
  return <section className={`${shell} min-h-[65vh] py-12 sm:py-17`}>
    {about ? <>
      <PageHeading label="খেলা সম্পর্কে" title="বিজয়ের সুর">ভিক্টরি টিউন বিডি বাংলাদেশের বিজয় দিবস উপলক্ষে তৈরি একটি সুর চেনার খেলা।</PageHeading>
      <div className="grid gap-4 md:grid-cols-2">
        <article className={`${panel} p-7`}><Icon name="flag" size={32} className="mb-5 text-mint"/><h2 className="text-2xl font-extrabold">কেন ১৬ ডিসেম্বর?</h2><p className="mt-3 leading-relaxed text-muted">{historyNotes[0]} মুক্তিযুদ্ধের সময় বেতারে গান ও সংবাদ প্রচার মানুষের কাছে খবর ও আশার বার্তা পৌঁছে দিত।</p></article>
        <article className={`${panel} p-7`}><Icon name="music" size={32} className="mb-5 text-[#ff8193]"/><h2 className="text-2xl font-extrabold">এই খেলায় কী শুনবে?</h2><p className="mt-3 leading-relaxed text-muted">কুইজে শুধু আপলোড করা ও সক্রিয় গানের যন্ত্রসংগীত বাজে। অন্তত {digits(questionCount)}টি ক্লিপ প্রস্তুত হলে খেলা শুরু করা যাবে।</p></article>
      </div>
    </> : <>
      <PageHeading label="খেলার নিয়ম" title="কীভাবে খেলবে">খেলা শুরু করো, সুর শোনো আর দেখো কতগুলো ঠিক ধরতে পারো।</PageHeading>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{steps.map(([icon, name, description], i) => <li className={`${panel} p-5`} key={name}>
        <div className="mb-4 flex items-center justify-between"><span className="levitate grid size-12 place-items-center rounded-xl text-mint"><Icon name={icon} size={23}/></span><span className="text-sm font-bold text-muted">{digits(`0${i + 1}`)}</span></div>
        <h2 className="text-xl font-extrabold tracking-tight">{name}</h2><p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
      </li>)}</ol>
    </>}
    <button onClick={onStart} className={`${red} mt-7`}>এখনই খেলো <Icon name="arrow" size={17}/></button>
  </section>
}

function ExitDialog() {
  const ref = useRef<HTMLDialogElement>(null)
  return <>
    <button className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-muted hover:bg-[#392226] hover:text-white" onClick={() => ref.current?.showModal()}><Icon name="close" size={17}/> খেলা ছাড়ো</button>
    <dialog ref={ref} onClick={(event) => { if (event.target === ref.current) ref.current?.close() }} aria-labelledby="exit-heading" className={`${panel} m-auto w-[min(92vw,420px)] p-6 text-ink backdrop:bg-black/75`}>
      <h2 id="exit-heading" className="text-2xl font-extrabold">খেলা ছেড়ে যাবে?</h2>
      <p className="mt-2 text-sm text-muted">এই খেলার স্কোর ও উত্তরগুলো আর থাকবে না। এই বার্তা খোলা থাকলেও সময় থামবে না।</p>
      <div className="mt-5 flex flex-wrap gap-2"><button autoFocus className={dark} onClick={() => ref.current?.close()}>খেলা চালিয়ে যাও</button><a className={light} href="#home" onClick={() => ref.current?.close()}>খেলা ছাড়ো</a></div>
    </dialog>
  </>
}

function Waveform({ playing, progress }: { playing: boolean; progress: number }) {
  return <div aria-hidden="true" className="flex h-10 w-full items-center justify-center gap-[2px] px-1 sm:h-12 sm:gap-[3px]">
    {Array.from({ length: 58 }, (_, i) => {
      const height = 10 + (Math.sin((i / 57) * Math.PI) ** .6) * (24 + 58 * Math.abs(Math.sin(i * .81) * Math.cos(i * .23)))
      return <span key={i} className={`w-full max-w-[6px] rounded-full odd:hidden lg:odd:block ${playing ? 'animate-signal' : ''} ${i / 58 <= progress ? (i % 6 === 0 ? 'bg-[#fb7784]' : 'bg-[#90edbe]') : 'bg-[#468270]'}`} style={{ height: `${height}%`, animationDelay: `${-(i % 9) * 139}ms`, animationDuration: `${620 + (i % 7) * 83}ms` }}/>
    })}
  </div>
}

function QuizGate({ onComplete }: { onComplete: (correct: number) => void }) {
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    // The free Render backend can take ~60 s to wake up from sleep.
    const timeout = window.setTimeout(() => { controller.abort(); setFailed(true) }, 90000)
    loadQuiz(controller.signal)
      .then((value) => { if (!controller.signal.aborted) setQuiz(value) })
      .catch(() => { if (!controller.signal.aborted) setFailed(true) })
      .finally(() => window.clearTimeout(timeout))
    return () => { controller.abort(); window.clearTimeout(timeout) }
  }, [attempt])
  if (quiz?.questions.length) return <Gameplay questions={quiz.questions} onComplete={onComplete}/>

  return <section className="hot-frame relative isolate mx-auto my-5 w-[calc(100%-1.5rem)] max-w-3xl overflow-hidden rounded-[1.65rem] text-center">
    <Ribbons/>
    <div className="px-5 py-12 sm:px-8">
      <Icon name="headphones" size={32} className="mx-auto mb-4 text-mint"/>
      <h1 className="text-3xl font-bold">{quizTitle}</h1>
      <p role="status" className="mx-auto mt-3 max-w-md text-base text-muted">
        {failed ? 'গানের তালিকা এখন পাওয়া যাচ্ছে না। কিছুক্ষণ পর আবার চেষ্টা করো।'
          : quiz ? `খেলা শুরু করতে ${digits(questionCount)}টি সক্রিয় অডিও ক্লিপ দরকার। এখন ${digits(quiz.available)}টি প্রস্তুত।`
            : 'গানের তালিকা আনা হচ্ছে…'}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {(failed || quiz) && <button className={dark} onClick={() => { setFailed(false); setQuiz(null); setAttempt((value) => value + 1) }}>আবার দেখো</button>}
        <a href="#home" className={light}>প্রচ্ছদে ফেরো</a>
      </div>
    </div>
  </section>
}

function Gameplay({ questions, onComplete }: { questions: Question[]; onComplete: (correct: number) => void }) {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])
  const [remaining, setRemaining] = useState(limit)
  const [status, setStatus] = useState<ClipStatus>('loading')
  const [volume, setVolume] = useState(.75)
  const [muted, setMuted] = useState(false)
  const clip = useRef<HTMLAudioElement>(null)
  const controller = useRef<ReturnType<typeof bindTimedClip> | null>(null)
  const question = questions[index]
  const pick = answers[index] ?? null
  const correct = countCorrect(questions, answers)
  const revealed = pick !== null
  const playing = status === 'playing'
  const [paused, setPaused] = useState(false)
  const togglePause = useCallback(() => setPaused((value) => !value), [])
  const progress = 1 - remaining / limit
  const needsRetry = !revealed && (status === 'blocked' || status === 'error')

  useLayoutEffect(() => {
    const audio = clip.current
    if (!audio) return
    const playback = bindTimedClip(audio, question.audioUrl, {
      status: setStatus,
      tick: setRemaining,
      resolve: (choice, deadline, now) => setAnswers((current) => recordAnswer(current, index, choice, deadline, now)),
    })
    controller.current = playback
    return () => { controller.current = null; playback.dispose() }
  }, [index, question])
  useLayoutEffect(() => { if (clip.current) { clip.current.volume = volume; clip.current.muted = muted } }, [volume, muted])
  useEffect(() => {
    if (paused && status === 'playing') controller.current?.pause()
    else if (!paused && status === 'paused') controller.current?.resume()
  }, [paused, status])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat || document.querySelector('dialog[open]')) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, button, a')) return
      event.preventDefault()
      togglePause()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [togglePause])
  useEffect(() => {
    if (!revealed || paused) return
    const id = window.setTimeout(() => {
      if (readRoute() !== 'play') return
      if (index === questions.length - 1) onComplete(correct)
      else setIndex(index + 1)
    }, 1800)
    return () => window.clearTimeout(id)
  }, [correct, index, onComplete, paused, questions.length, revealed])
  const correctTitle = question.choices.find((choice) => choice.id === question.correctId)?.title
  const successful = pick !== null && question.choices[pick]?.id === question.correctId
  const stamp = (time: number) => digits(`${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`)
  return <section className="hot-frame relative isolate mx-auto my-3 w-[calc(100%-1.5rem)] max-w-[1440px] overflow-hidden rounded-[1.65rem] px-3 py-3 sm:my-3 sm:w-[calc(100%-2.5rem)] sm:rounded-[2.35rem] sm:px-7 sm:py-4 lg:px-9">
    <Ribbons/>
    <div className="mx-auto grid max-w-[1160px] grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 border-b border-mint/25 pb-2 sm:grid-cols-[1fr_auto_1fr_auto] sm:gap-x-5">
      <div><Logo tagline/></div>
      <div className="col-start-1 row-start-2 border-l-2 border-mint/65 pl-3 sm:col-start-2 sm:row-start-1">
        <p className="text-sm leading-tight text-muted">{quizTitle}</p>
        <p className="mt-1 text-lg leading-tight font-bold">প্রশ্ন {digits(index + 1)} <span className="text-muted">/ {digits(questions.length)}</span></p>
      </div>
      <p className="col-start-2 row-start-2 flex items-center justify-self-end gap-2 text-muted sm:col-start-3 sm:row-start-1"><Icon name="trophy" size={19} className="text-gold"/><span className="text-sm">স্কোর</span><span className="text-2xl leading-none font-bold text-gold">{digits(correct)}</span></p>
      <div className="col-start-2 row-start-1 justify-self-end flex items-center gap-1 sm:col-start-4 sm:border-l sm:border-mint/25 sm:pl-3"><button type="button" onClick={togglePause} aria-pressed={paused} className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold hover:bg-[#204f3c] hover:text-white ${paused ? 'text-mint' : 'text-muted'}`}><Icon name={paused ? 'play' : 'pause'} size={17}/> {paused ? 'চালিয়ে যাও' : 'থামাও'}</button><ExitDialog/></div>
    </div>
    <div className="relative mx-auto mt-3 grid max-w-[1120px] grid-cols-[1fr_auto] items-center gap-2 sm:mt-4 lg:grid-cols-[5.5rem_1fr_5.5rem] lg:gap-x-5">
      <audio ref={clip} preload="auto"/>
      <div className="py-1 text-center lg:col-start-2">
        <p className="mb-1 text-sm font-semibold text-mint">সুর চেনার পর্ব</p>
        <h1 className="text-[clamp(1.6rem,3.6vw,3rem)] leading-tight font-bold">এটি কোন <span className="text-[#ff7184]">গান?</span></h1>
      </div>
      <div role="timer" aria-label={`${digits(Math.ceil(remaining))} সেকেন্ড বাকি`} className="relative grid size-[76px] place-items-center rounded-full bg-[#060e0b] text-white shadow-[0_0_21px_#fd3a5250,0_9px_15px_#000a] sm:size-[84px] lg:row-span-2 lg:size-[88px] lg:self-center">
        <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 size-full -rotate-90">
          <defs><linearGradient id="clock-ring"><stop stopColor="#ff455d"/><stop offset=".34" stopColor="#fc2746"/><stop offset="1" stopColor="#41ed9d"/></linearGradient></defs>
          <circle cx="50" cy="50" r="45" fill="none" stroke="#355346" strokeWidth="8"/>
          <motion.circle cx="50" cy="50" r="45" fill="none" stroke={remaining <= 3 ? '#ff536a' : 'url(#clock-ring)'} strokeWidth="8" strokeLinecap="round" initial={false} animate={{ pathLength: remaining / limit }} transition={{ duration: .12, ease: 'linear' }}/>
        </svg>
        <div className="text-center"><div className="text-2xl leading-none font-extrabold tabular-nums sm:text-3xl">{digits(Math.ceil(remaining))}</div><div className="text-xs leading-tight sm:text-sm">সেকেন্ড</div></div>
      </div>
      <div className="levitate col-span-2 grid min-h-[60px] w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 rounded-[1.4rem] px-3 py-2 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] sm:gap-x-3 sm:px-4 lg:col-span-1 lg:col-start-2">
        {needsRetry
          ? <button className={`${dark} col-span-2 sm:col-span-1`} onClick={() => controller.current?.retry()}><Icon name="play" size={17}/>{status === 'blocked' ? 'শুরু করো' : 'আবার চেষ্টা করো'}</button>
          : <span className="col-span-2 inline-flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-muted sm:col-span-1"><Icon name="headphones" size={19} className="text-mint"/>
          {paused ? 'খেলা থেমে আছে' : revealed ? 'সুর থেমেছে' : playing ? 'সুর বাজছে' : 'সুর প্রস্তুত হচ্ছে…'}</span>}
        <div className="min-w-0">
          <Waveform playing={playing} progress={progress}/>
          <progress aria-label="সুর কতটা বেজেছে" className="sr-only" value={progress} max={1}/>
        </div>
        <span className="justify-self-end whitespace-nowrap text-sm font-extrabold tabular-nums">{stamp(limit - remaining)} / {stamp(limit)}</span>
        <div className="col-span-2 flex items-center justify-end gap-1.5 sm:col-span-1">
          <button className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-[#204f3c]" aria-label="শব্দ বন্ধ" aria-pressed={muted} onClick={() => setMuted(!muted)}><Icon name={muted || volume === 0 ? 'muted' : 'volume'} size={21}/></button>
          <input type="range" aria-label="শব্দের মাত্রা" min="0" max="1" step=".01" value={volume} onChange={(e) => { setVolume(e.target.valueAsNumber); setMuted(false) }} className="h-11 w-full min-w-0 max-w-16 accent-mint sm:w-14"/>
        </div>
      </div>
    </div>
    <p className="mx-auto mt-3 flex max-w-[1160px] flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <span className="text-lg font-bold">একটি উত্তর বেছে নাও</span>
      <span className="text-sm text-muted">{paused ? 'খেলা থেমে আছে। চালিয়ে যাও চাপলে আবার শুরু হবে।' : revealed ? 'উত্তর নিচে দেখো।' : playing ? 'সঠিক উত্তরে ১ পয়েন্ট।' : 'সুর বাজলেই উত্তর দিতে পারবে।'}</span>
    </p>
    {needsRetry && <p role="alert" className="mt-2 text-center text-sm text-[#ffd2d6]">{status === 'blocked' ? 'ব্রাউজার নিজে থেকে সুর বাজাতে দেয়নি। শুরু করো চাপলেই সুর ও সময় একসঙ্গে শুরু হবে।' : 'সুরটি বাজানো গেল না। সময় শুরু হয়নি। আবার চেষ্টা করো।'}</p>}
    <div className="relative mx-auto mt-2 max-w-[1160px]">
    {paused && <div className="absolute inset-0 z-10 grid place-items-center"><button type="button" onClick={togglePause} className={dark}><Icon name="play" size={17}/> চালিয়ে যাও</button></div>}
    <div className={`grid gap-2.5 transition-[filter,opacity] sm:grid-cols-2 sm:gap-3 lg:gap-4 ${paused ? 'pointer-events-none opacity-60 blur-sm' : ''}`} aria-hidden={paused || undefined} role="group" aria-label="উত্তরের বিকল্প">
      {question.choices.map((choice, i) => {
        const isCorrect = revealed && choice.id === question.correctId
        const isWrong = revealed && pick === i && !isCorrect
        const redAccent = isWrong
        return <button key={choice.id} disabled={revealed || !playing} aria-pressed={pick === i} onClick={() => controller.current?.answer(i)} className={`levitate relative isolate flex min-h-[64px] items-center gap-3 overflow-hidden rounded-[1.35rem] p-3 text-left transition-[transform,filter,box-shadow] enabled:hover:-translate-y-1 enabled:hover:brightness-125 sm:min-h-[76px] sm:gap-4 sm:px-5 ${isCorrect ? 'ring-2 ring-mint' : redAccent ? 'ring-1 ring-[#fd5369]' : 'ring-1 ring-[#46dba6]/70'}`}>
          <Ribbons compact/>
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl border text-lg font-bold sm:size-11 ${redAccent ? 'border-[#ff8898] bg-[#4e2330] text-[#ffc3cb]' : isCorrect ? 'border-mint bg-[#1b694a] text-white' : 'border-[#549079] bg-[#122d23] text-mint'}`}>{'কখগঘ'[i]}</span>
          <span className="min-w-0 grow text-[clamp(1.15rem,2vw,1.6rem)] leading-tight font-semibold">{choice.title}</span>
          {(isCorrect || isWrong) && <Icon name={isCorrect ? 'check' : 'close'} className={isCorrect ? 'text-mint' : 'text-[#ffa4b1]'}/>}
          {isCorrect && <span className="sr-only">সঠিক উত্তর</span>}
        </button>
      })}
    </div>
    </div>
    {revealed && <div role="status" className={`mx-auto mt-3 max-w-[1160px] rounded-xl border px-4 py-3 ${successful ? 'border-[#55c897] bg-[#123729] text-mint' : 'border-[#d45669] bg-[#351820] text-[#ffb7c2]'}`}>
      <p className="text-lg font-bold">{successful ? 'সঠিক! +১ পয়েন্ট' : status === 'interrupted' ? 'সুর বাজানো বন্ধ হয়েছে · +০ পয়েন্ট' : pick === -1 ? 'সময় শেষ! +০ পয়েন্ট' : 'উত্তর মেলেনি · +০ পয়েন্ট'} <span className="font-semibold text-white">· সঠিক উত্তর: {correctTitle}</span></p>
    </div>}
    <div className="mx-auto mt-3 flex max-w-[1160px] flex-wrap items-end justify-between gap-3 border-t border-mint/25 pt-3 sm:mt-4">
      <div className="min-w-28 grow pb-1"><p className="mb-1.5 text-sm font-semibold text-muted">{digits(answers.length)} / {digits(questions.length)} প্রশ্ন শেষ</p><progress className="block h-2 w-full overflow-hidden rounded-full border border-[#408269] bg-[#0d2f24] [&::-moz-progress-bar]:bg-mint [&::-webkit-progress-bar]:bg-[#0d2f24] [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-mint" aria-label="রাউন্ডের অগ্রগতি" value={answers.length} max={questions.length}/></div>
      {revealed && <p className="text-sm text-muted">{index === questions.length - 1 ? 'ফলাফল আসছে…' : 'পরের প্রশ্ন আসছে…'}</p>}
    </div>
  </section>
}

function Results({ correct, onStart }: { correct: number; onStart: () => void }) {
  const reduced = useReducedMotion()
  const score = correct
  const [count, setCount] = useState(reduced ? score : 0)
  const [message, setMessage] = useState('')
  const achievement = correct >= 17 ? 'সুরের ওস্তাদ' : correct >= 11 ? 'সুরের সন্ধানী' : 'নবীন শ্রোতা'
  useEffect(() => {
    if (reduced || !score) return
    let id = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 800)
      setCount(Math.round(score * (1 - (1 - t) ** 3)))
      if (t < 1) id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [reduced, score])
  async function downloadCard() {
    const canvas = document.createElement('canvas')
    canvas.width = 1080; canvas.height = 660
    const ctx = canvas.getContext('2d')
    if (!ctx) { setMessage('স্কোরকার্ড তৈরি করা গেল না।'); return }
    await document.fonts.load('700 56px "Hind Siliguri"').catch(() => [])
    ctx.fillStyle = '#092c22'; ctx.fillRect(0, 0, 1080, 660)
    ctx.fillStyle = '#cf1737'; ctx.beginPath(); ctx.arc(835, 325, 164, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#f6a0a8'; ctx.lineWidth = 2
    for (let r = 35; r < 155; r += 15) { ctx.beginPath(); ctx.arc(835, 325, r, 0, Math.PI * 2); ctx.stroke() }
    ctx.fillStyle = '#94edbf'; ctx.font = 'bold 27px "Hind Siliguri", sans-serif'; ctx.fillText('ভিক্টরি টিউন বিডি  /  ১৬ ডিসেম্বর', 65, 111)
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 56px "Hind Siliguri", sans-serif'; ctx.fillText(achievement, 65, 224)
    ctx.font = 'bold 100px "Hind Siliguri", sans-serif'; ctx.fillText(digits(`${score} / ${questionCount}`), 65, 362)
    ctx.font = 'bold 30px "Hind Siliguri", sans-serif'; ctx.fillText(`${digits(correct)}টি সঠিক উত্তর  ·  ${digits(accuracy(correct))}% সঠিক`, 67, 440)
    ctx.fillStyle = '#f2c66d'; ctx.font = 'bold 24px "Hind Siliguri", sans-serif'; ctx.fillText(quizTitle, 67, 545)
    const link = document.createElement('a'); link.download = 'বিজয়ের-স্কোর.png'; link.href = canvas.toDataURL('image/png'); link.click()
    setMessage('স্কোরকার্ড নামানো হয়েছে।')
  }
  return <section className={`${shell} max-w-[930px] py-10 sm:py-14`}>
    <div className="hot-frame relative isolate overflow-hidden rounded-3xl px-4 py-10 text-center text-white sm:px-10">
      <Ribbons/>
      {!reduced && Array.from({ length: 18 }, (_, i) => <motion.span key={i} aria-hidden="true" className={`absolute top-[12%] left-1/2 -z-10 h-2.5 w-1.5 rounded-sm ${i % 3 === 0 ? 'bg-gold' : i % 3 === 1 ? 'bg-mint' : 'bg-[#f26b7d]'}`} initial={{ x: 0, y: 0, opacity: 0 }} animate={{ x: (i - 8.5) * 42, y: 30 + (i % 5) * 55, rotate: i * 37, opacity: [0, .9, 0] }} transition={{ duration: 1.5, delay: i * .02 }}/>)}
      <div className="mx-auto mb-4 grid size-[76px] place-items-center rounded-full border border-gold/60 bg-[#2f3c2c] text-gold"><Icon name="trophy" size={36}/></div>
      <p className={`${eyebrow} text-mint`}>খেলা শেষ · {quizTitle}</p>
      <h1 className="mt-2 text-4xl font-extrabold sm:text-6xl">{achievement}</h1>
      <p aria-label={`চূড়ান্ত স্কোর ${digits(questionCount)}-এর মধ্যে ${digits(score)}`} className="mt-4 font-extrabold tabular-nums"><span aria-hidden="true" className="text-6xl text-gold">{digits(count)}</span><span aria-hidden="true" className="ml-2 text-xl">/ {digits(questionCount)}</span></p>
      <div className="mx-auto mt-6 grid max-w-lg grid-cols-3 gap-1.5 sm:gap-3">{[['সঠিক', correct], ['সঠিক হয়নি', questionCount - correct], ['সঠিকের হার', `${accuracy(correct)}%`]].map(([label, value]) => <div key={label} className="levitate rounded-xl py-3"><div className="text-2xl font-extrabold">{digits(value)}</div><div className="text-sm font-bold text-[#c7ded3]">{label}</div></div>)}</div>
      <div className="mt-7 flex flex-wrap justify-center gap-2"><button onClick={onStart} className={red}><Icon name="replay" size={17}/> আবার খেলো</button><button onClick={downloadCard} className={light}><Icon name="share" size={17}/> স্কোরকার্ড নামাও</button></div>
      {message && <p role="status" className="mt-3 text-sm text-mint">{message}</p>}
    </div>
    <p className="mt-4 text-center text-sm text-muted">তোমার স্কোর কোথাও জমা হয় না। চাইলে স্কোরকার্ড নামিয়ে রাখো।</p>
  </section>
}

const links = [
  ['home', 'প্রচ্ছদ'],
  ['how', 'কীভাবে খেলবে'],
  ['about', 'সম্পর্কে'],
]
const readRoute = () => location.hash.replace(/^#/, '') || 'home'

export default function App() {
  const [route, setRoute] = useState(readRoute)
  const [menu, setMenu] = useState(false)
  const [result, setResult] = useState<number | null>(null)
  const main = useRef<HTMLElement>(null)
  const lastRoute = useRef('')
  const home = !['how', 'about', 'play', 'results'].includes(route)
  const page = home ? 'home' : route
  useEffect(() => {
    const update = () => { setRoute(readRoute()); setMenu(false) }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  useEffect(() => {
    if (route === 'results' && result === null) {
      location.replace('#home')
      return
    }
    if (lastRoute.current === route) return
    const previous = lastRoute.current
    lastRoute.current = route
    if (previous) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      main.current?.focus({ preventScroll: true })
    }
  }, [route, result])

  function start() {
    location.hash = 'play'
    setResult(null); setMenu(false); setRoute('play')
  }
  const complete = useCallback((correct: number) => {
    setResult(correct)
    location.hash = 'results'
  }, [])
  return <MotionConfig reducedMotion="user">
    <a href="#main-content" onClick={(event) => { event.preventDefault(); main.current?.focus() }} className="levitate sr-only z-30 rounded-md p-3 focus:not-sr-only focus:absolute focus:top-2 focus:left-2">মূল অংশে যাও</a>
    {route !== 'play' && <header className="levitate relative z-20 mx-auto mt-3 w-[calc(100%-1.5rem)] max-w-[1440px] rounded-[1.35rem] sm:mt-5 sm:w-[calc(100%-3rem)] sm:rounded-[1.75rem]">
      <div className={`${shell} flex min-h-[69px] items-center justify-between gap-3`}>
        <Logo/>
          <nav aria-label="প্রধান মেনু" className="hidden items-center gap-6 lg:flex">
            {links.map(([href, label]) => <a key={href} href={`#${href}`} aria-current={page === href ? 'page' : undefined} className={`relative inline-flex min-h-11 items-center rounded-md px-1 text-sm font-extrabold ${page === href ? 'text-mint after:absolute after:right-1 after:bottom-1 after:left-1 after:h-0.5 after:rounded-full after:bg-mint after:shadow-[0_0_9px_#6cffb8]' : 'text-muted hover:text-ink'}`}>{label}</a>)}
          </nav>
          <div className="flex items-center gap-2.5">
            <button onClick={start} className={`${dark} hidden min-h-11 px-3.5 sm:inline-flex`}><Icon name="play" size={15}/>এখনই খেলো</button>
            <button aria-controls="mobile-menu" aria-expanded={menu} aria-label={menu ? 'মেনু বন্ধ করো' : 'মেনু খোলো'} onClick={() => setMenu(!menu)} className="levitate grid size-11 place-items-center rounded-full lg:hidden"><Icon name={menu ? 'close' : 'menu'}/></button>
          </div>
      </div>
      {menu && <nav id="mobile-menu" aria-label="মোবাইল মেনু" onKeyDown={(e) => { if (e.key === 'Escape') { setMenu(false); document.querySelector<HTMLButtonElement>('[aria-controls="mobile-menu"]')?.focus() } }} className={`${shell} grid gap-1 border-t border-[#355a4b] py-3 lg:hidden`}>
        {links.map(([href, label]) => <a key={href} href={`#${href}`} onClick={() => setMenu(false)} aria-current={page === href ? 'page' : undefined} className="flex min-h-11 items-center rounded-lg px-2 text-sm font-extrabold hover:bg-[#193d30]">{label}</a>)}
        <div className="mt-2 sm:hidden"><button onClick={start} className={dark}>এখনই খেলো</button></div>
      </nav>}
    </header>}
    <main id="main-content" ref={main} tabIndex={-1} className="outline-none">
      <motion.div key={page} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .22 }}>
        {home && <Home onStart={start}/>}
        {route === 'how' && <InfoPage about={false} onStart={start}/>}
        {route === 'about' && <InfoPage about onStart={start}/>}
        {route === 'play' && <QuizGate onComplete={complete}/>}
        {route === 'results' && result !== null && <Results correct={result} onStart={start}/>}
      </motion.div>
    </main>
    {route !== 'play' && <footer className="levitate mx-auto mb-4 w-[calc(100%-1.5rem)] max-w-[1440px] rounded-[1.35rem] sm:w-[calc(100%-3rem)]"><div className={`${shell} flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4`}><Logo/><p className="text-sm font-semibold text-muted">বাংলাদেশের বিজয় দিবস উদ্‌যাপনে।</p><a href="#about" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-extrabold text-mint">খেলা সম্পর্কে <Icon name="arrow" size={16}/></a></div><p className="border-t border-[#355a4b] px-4 py-3 text-center text-xs font-semibold text-muted">Copyright © 2025 • Built By: Dev Soma Jahan Madhobilata</p></footer>}
  </MotionConfig>
}
