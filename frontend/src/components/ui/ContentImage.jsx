import { ImageOff } from 'lucide-react';
import { useState } from 'react';

export default function ContentImage({ src, alt, eager = false }) {
  const [failed, setFailed] = useState('');
  if (!src || failed === src) {
    return <div className="image-placeholder content-image-placeholder" role="img" aria-label="Photo unavailable"><ImageOff aria-hidden="true" /></div>;
  }
  return <img src={src} alt={alt || ''} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(src)} />;
}
