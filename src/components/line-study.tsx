export function LineStudy() {
  return (
    <svg className="study" viewBox="0 0 440 400" aria-hidden="true" fill="none" stroke="currentColor">
      <path d="M0 6h12M6 0v12M428 6h12M434 0v12M0 394h12M6 388v12M428 394h12M434 388v12" />
      <g strokeWidth="2.2" transform="translate(237 218) scale(.86) rotate(-35)">
        {Array.from({ length: 38 }, (_, i) => (
          <ellipse key={i} cx={(i - 18.5) * 5.6} cy="0" rx="86" ry="157"
            transform={`rotate(${(i - 18.5) * 3.2} ${(i - 18.5) * 5.6} 0)`} />
        ))}
      </g>
    </svg>
  );
}
