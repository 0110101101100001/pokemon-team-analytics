/**
 * Carregamento de listas e modais: uma pincelada que se desenha da esquerda para a direita e sai pela direita, sem
 * fim (indeterminada). Com movimento reduzido, a pincelada fica parada e inteira.
 */
export default function BrushLoader({ label, className = '' }) {
  return (
    <div role="status" className={`flex flex-col items-center justify-center gap-2 ${className}`}>
      <svg aria-hidden="true" focusable="false" viewBox="0 0 160 14" className="h-3.5 w-40 overflow-visible">
        <path d="M5 8.5C26 5 47 4.6 70 6.4s45 3.2 64 1.2c8-.8 14-1.6 21-1.4" pathLength="100" className="fill-none stroke-ink/10" strokeWidth="5" strokeLinecap="round" />
        <path d="M5 8.5C26 5 47 4.6 70 6.4s45 3.2 64 1.2c8-.8 14-1.6 21-1.4" pathLength="100" className="brush-loader-stroke fill-none" strokeWidth="5" strokeLinecap="round" />
      </svg>
      {label && <span className="font-reading text-sm italic text-brown">{label}</span>}
    </div>
  );
}
