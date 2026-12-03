export default function CountBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span
      key={count}
      className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 animate-[badge-pop_300ms_ease-out] items-center justify-center rounded-full bg-brand-600 px-1 text-[11px] font-bold text-white"
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}
