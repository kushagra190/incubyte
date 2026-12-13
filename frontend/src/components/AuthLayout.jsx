export default function AuthLayout({
  image,
  imageAlt,
  eyebrow,
  title,
  description,
  children,
}) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
      <div className="grid overflow-hidden rounded-card border border-border bg-surface md:grid-cols-2">
        <section className="flex items-center justify-center p-5 sm:p-8 lg:p-12">
          <div className="w-full max-w-md">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-content-secondary">
              {eyebrow}
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-content-primary sm:text-4xl">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-6 text-content-secondary">
              {description}
            </p>
            {children}
          </div>
        </section>
        <figure className="relative min-h-64 bg-surface-raised sm:min-h-80 md:min-h-[640px]">
          <img
            src={image}
            alt={imageAlt}
            loading="eager"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </figure>
      </div>
    </main>
  );
}
