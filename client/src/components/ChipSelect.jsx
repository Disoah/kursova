/**
 * Вибір одного або кількох значень у вигляді «чипів».
 * Використовується в анкеті генератора, формі ідеї та формі отримувача.
 */
export default function ChipSelect({ options, value, onChange, multiple = false, max, label, allowEmpty = true }) {
  const selected = multiple ? value || [] : value;

  function handleClick(key) {
    if (multiple) {
      const next = selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key];
      onChange(next);
    } else if (selected === key) {
      if (allowEmpty) onChange('');
    } else {
      onChange(key);
    }
  }

  return (
    <div className="chip-select" role="group" aria-label={label}>
      {options.map((option) => {
        const active = multiple ? selected.includes(option.key) : selected === option.key;
        const limitReached = multiple && max && !active && selected.length >= max;
        return (
          <button
            type="button"
            key={option.key}
            className={`chip ${active ? 'chip--active' : ''}`}
            aria-pressed={active}
            disabled={limitReached}
            onClick={() => handleClick(option.key)}
          >
            {option.icon && <span aria-hidden="true">{option.icon}</span>}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
