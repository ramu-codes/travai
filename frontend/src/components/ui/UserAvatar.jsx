import { useState } from 'react';
import { UserRound } from 'lucide-react';

export default function UserAvatar({ user, size = 'normal' }) {
  const [image, setImage] = useState({});
  const src = user?.avatarUrl;
  const initials = user?.name?.trim().split(/\s+/).filter(Boolean).map((word) => Array.from(word)[0]).slice(0, 2).join('').toLocaleUpperCase();
  const loaded = image.src === src && image.loaded;
  return <span className={`user-avatar user-avatar--${size}`} aria-hidden="true">
    {initials || <UserRound size={17} />}
    {src && !(image.src === src && image.failed) && <img src={src} alt="" referrerPolicy="no-referrer" decoding="async"
      className={loaded ? 'is-loaded' : ''} onLoad={() => setImage({ src, loaded: true })} onError={() => setImage({ src, failed: true })} />}
  </span>;
}
