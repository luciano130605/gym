import QRCode from 'qrcode'
import { useEffect, useState } from 'react'

export function Qr({ text, size = 104 }: { text: string; size?: number }) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    QRCode.toString(text, { type: 'svg', margin: 0, color: { dark: '#0E0E10', light: '#FFFFFF' } }).then(setSvg, () => setSvg(''))
  }, [text])
  return <div role="img" aria-label="Código QR de tu pase" style={{ width: size, height: size }} className="[&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
}
