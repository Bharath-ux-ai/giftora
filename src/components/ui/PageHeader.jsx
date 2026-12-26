export default function PageHeader({ title, children, above }) {
  return (
    <header className="bg-blush">
      <div className="page pt-8 pb-10 lg:pt-10 lg:pb-12">
        {above && <div className="mb-5">{above}</div>}
        <h1 className="text-title">{title}</h1>
        {children && <div className="mt-3 max-w-2xl text-lg text-muted">{children}</div>}
      </div>
    </header>
  )
}
