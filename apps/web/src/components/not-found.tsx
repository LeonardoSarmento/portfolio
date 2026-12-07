export function NotFound({ title, hint }: { title: string; hint?: string }) {
  return (
    <div>
      <h1 className="font-heading text-xl font-semibold">{title}</h1>
      {hint ? <p className="text-muted-foreground mt-2 text-sm">{hint}</p> : null}
    </div>
  );
}
