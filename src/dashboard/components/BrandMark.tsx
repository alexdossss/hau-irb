import { Icon } from '@iconify-icon/react'

type BrandMarkProps = {
  tone: 'onDark' | 'onLight'
}

const toneClasses = {
  onDark: { badge: 'bg-gold text-sidebar', subtitle: 'text-white/65', title: 'text-white' },
  onLight: { badge: 'bg-brand text-white', subtitle: 'text-gray-500', title: 'text-gray-900' },
}

function BrandMark({ tone }: BrandMarkProps) {
  const classes = toneClasses[tone]
  return (
    <span className="flex items-center gap-2.5">
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${classes.badge}`}>
        <Icon noobserver icon="mdi:shield-check" className="text-lg" />
      </span>
      <span className="flex flex-col gap-1">
        <span className={`text-sm font-bold leading-4 ${classes.title}`}>HAU-IRB</span>
        <span className={`text-[11px] leading-3 ${classes.subtitle}`}>Ethics Review System</span>
      </span>
    </span>
  )
}

export default BrandMark
