import icon from '../assets/icon.svg'
import symbolInverse from '../assets/brand/symbol-inverse.svg'
import horizontal from '../assets/brand/logo-horizontal.svg'
import horizontalInverse from '../assets/brand/logo-horizontal-inverse.svg'

export default function BrandLogo({ inverse = false, markOnly = false, className = '' }: { inverse?: boolean; markOnly?: boolean; className?: string }) {
  const source = markOnly ? inverse ? symbolInverse : icon : inverse ? horizontalInverse : horizontal
  return <span className={`brand-logo ${inverse ? 'brand-logo-inverse' : ''} ${markOnly ? 'brand-logo-mark-only' : ''} ${className}`}>
    <img src={source} alt="LaundryMoe" width={markOnly ? 1024 : 1299} height={markOnly ? 1024 : 397} className={markOnly ? 'brand-logo-icon' : 'brand-logo-horizontal'} />
  </span>
}
