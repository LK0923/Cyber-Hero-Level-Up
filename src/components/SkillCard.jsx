import { useRef } from 'react';
import { Sheet } from './GameControls.jsx';

export function SkillCard({ level, hero, locale, onSfx }) {
  const dialog = useRef(null);
  const art = level.card.artByHero[hero.id];
  const zoom = { en: 'Enlarge', th: 'ขยาย', id: 'Perbesar' }[locale] || '放大';
  return (
    <>
      <button
        className={level.id >= 5 ? 'skill-zoom wide-card' : 'skill-zoom'}
        aria-label={zoom + ' · ' + level.card.name}
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          onSfx('card');
          dialog.current.showModal();
          dialog.current.scrollTop = 0;
        }}
      >
        <img data-skill={level.id} src={art} alt="" />
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6M10 6v8M6 10h8" />
        </svg>
      </button>
      <Sheet dialog={dialog} locale={locale} title={level.card.name} className="card-detail">
        <img src={art} alt={level.card.name} />
        <h3>{level.card.concept}</h3>
        <p>{level.explanation}</p>
      </Sheet>
    </>
  );
}
