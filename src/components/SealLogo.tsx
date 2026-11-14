type SealLogoProps = {
  className?: string
}

function SealLogo({ className = 'h-9 w-9' }: SealLogoProps) {
  return <img src="/hau-seal.png" alt="" aria-hidden="true" className={`shrink-0 rounded-full ${className}`} />
}

export default SealLogo
