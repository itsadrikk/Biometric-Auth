export default function AuthCard({
  title,
  icon,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="mt-6 flex  max-w-md flex-col items-stretch rounded-card border border-border bg-surface p-6 shadow-xl sm:p-8">
      {icon && (
        <div className="mx-auto mb-4 flex h-16 w-16  items-center justify-center rounded-full bg-soft-blue  text-primary">
          {icon}
        </div>
      )}
      <h1 className="mb-2 text-center text-2xl font-extrabold tracking-tight text-navy">
        {title}
      </h1>
      {subtitle && (
        <p className="mb-6 text-center text-sm text-muted">{subtitle}</p>
      )}
      {children}
      {footer && <p className="mt-6 text-center text-sm text-navy">{footer}</p>}
    </div>
  );
}
