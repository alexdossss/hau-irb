import SealLogo from '@/components/SealLogo'

type BrandMarkProps = {
  tone: 'onDark' | 'onLight'
}

const toneClasses = {
  onDark: { subtitle: 'text-white/65', title: 'text-white' },
  onLight: { subtitle: 'text-gray-500', title: 'text-gray-900' },
}

function BrandMark({ tone }: BrandMarkProps) {
  const classes = toneClasses[tone]
  return (
    <span className="flex items-center gap-2.5">
      <SealLogo className="h-8 w-8" />
      <span className="flex flex-col gap-1">
        <span className={`text-sm font-bold leading-4 ${classes.title}`}>HAU-IRB</span>
        <span className={`text-[11px] leading-3 ${classes.subtitle}`}>Ethics Review System</span>
      </span>
    </span>
  )
}

export default BrandMark
