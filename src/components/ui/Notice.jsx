/** Plain-spoken message about something the visitor should know, such as a feature that is not live yet. */
export default function Notice({ title, children, className = '', ...props }) {
  return (
    <div className={`rounded-xl bg-sky px-5 py-4 text-[0.9375rem] ${className}`} {...props}>
      {title && <p className="font-medium text-charcoal">{title}</p>}
      <div className="text-muted">{children}</div>
    </div>
  )
}
