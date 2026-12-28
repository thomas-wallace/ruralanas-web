/**
 * Trampa para bots: un campo fuera de la vista y del orden de tabulación. Una
 * persona no lo ve; quien lo completa es un programa (ver `lib/leads/actions`).
 */
export function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Web
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  )
}
