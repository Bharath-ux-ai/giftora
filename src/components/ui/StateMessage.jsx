/** Shared layout for empty, error and not-found states. */
export default function StateMessage({ title, children, action, as: Heading = 'h2', role }) {
  return (
    <div role={role} className="page py-16 lg:py-24">
      <div className="mx-auto max-w-lg px-2 py-8 text-center sm:px-10">
        <Heading className="text-heading">{title}</Heading>
        <p className="mt-3 text-muted">{children}</p>
        {action && <div className="mt-8">{action}</div>}
      </div>
    </div>
  )
}
