/** Індикатор кроків покрокової анкети генератора. */
export default function StepIndicator({ steps, current, onStepClick }) {
  return (
    <ol className="steps" aria-label="Кроки анкети">
      {steps.map((step, index) => {
        const state = index < current ? 'done' : index === current ? 'current' : 'todo';
        return (
          <li key={step} className={`steps__item steps__item--${state}`}>
            <button
              type="button"
              className="steps__button"
              onClick={() => onStepClick(index)}
              disabled={index > current}
              aria-current={index === current ? 'step' : undefined}
            >
              <span className="steps__number">{index < current ? '✓' : index + 1}</span>
              <span className="steps__label">{step}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
