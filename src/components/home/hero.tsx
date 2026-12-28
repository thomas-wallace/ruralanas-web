import Image from 'next/image'

import { homeContent } from '@/content/home'
import type { Dictionary } from '@/lib/i18n'

export function Hero({ dict }: { dict: Dictionary }) {
  return (
    <header
      id="top"
      className="relative flex min-h-screen items-end overflow-hidden px-[var(--spacing-gutter)] pb-[clamp(120px,16vh,170px)]"
    >
      {/* Fondo liso y oscuro: es lo que se ve mientras carga la foto. */}
      <div className="absolute inset-0 bg-[#14110e]" />

      {/* Decorativa: el mensaje está en el texto. */}
      <Image
        src={homeContent.hero.photo.src}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
        style={{ objectPosition: homeContent.hero.photo.position }}
      />

      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 90% at 70% 20%,rgba(178,138,94,.14),transparent 55%),linear-gradient(180deg,rgba(20,17,14,.45) 0%,rgba(20,17,14,.1) 40%,rgba(20,17,14,.92) 100%)',
        }}
      />

      <div className="relative z-3 max-w-[1000px]">
        <div className="mb-6 font-sans text-[13px] tracking-[0.22em] text-caramel uppercase">
          {dict.hero.eyebrow}
        </div>
        <h1 className="m-0 font-display text-[clamp(52px,9vw,140px)] font-medium leading-[0.95] tracking-[-0.02em] text-paper">
          {dict.hero.titleTop}
          <br />
          {dict.hero.titleBottom}
        </h1>
        <p className="mt-7 max-w-[540px] text-[clamp(16px,1.6vw,20px)] leading-relaxed text-paper/80">
          {dict.hero.lead}
        </p>
      </div>
    </header>
  )
}
