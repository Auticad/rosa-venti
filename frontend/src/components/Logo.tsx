/** Una rosa a otto punte. */
export default function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-16 -16 32 32" className="me-2" aria-hidden="true">
      <path d="M0-9 1.7-1.7 9 0 1.7 1.7 0 9-1.7 1.7-9 0-1.7-1.7Z" transform="rotate(45)" fill="var(--rose-soft)" />
      <path d="M0-15 3-3 15 0 3 3 0 15-3 3-15 0-3-3Z" fill="var(--tblr-primary)" />
      <path d="M0-15 3-3 0 0Z" fill="var(--north)" />
    </svg>
  )
}
