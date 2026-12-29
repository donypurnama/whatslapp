import Link from "next/link";

type BrandProps = {
  compact?: boolean;
  light?: boolean;
};

export function Brand({ compact = false, light = false }: BrandProps) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#25D366] text-white shadow-sm">
        <svg viewBox="0 0 32 32" fill="none" className="h-7 w-7" aria-hidden="true">
          <path
            d="M16 4.5C9.65 4.5 4.5 9.35 4.5 15.35c0 2.2.7 4.3 2 6.05L5 27.5l6.35-1.65c1.45.75 3.05 1.1 4.65 1.1 6.35 0 11.5-4.85 11.5-10.85S22.35 4.5 16 4.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M12 11.5c.45-.6 1-.55 1.35.1l1.2 2.1c.25.45.1.8-.25 1.2l-.65.7c.85 1.55 2.05 2.7 3.7 3.5l.65-.8c.35-.4.75-.5 1.2-.25l2 1.1c.65.35.7.9.2 1.45-.75.85-1.7 1.2-2.8 1.05-3.95-.6-7.4-3.95-8.05-7.7-.2-1.05.35-1.95 1.45-2.45Z"
            fill="currentColor"
          />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-tight">
          <span className={`text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-slate-900"}`}>
            Whas<span className="text-[#25D366]">Lap</span>
          </span>
          <span className={`mt-0.5 text-[10px] font-medium tracking-wide ${light ? "text-slate-300" : "text-slate-500"}`}>
            WHATSAPP GATEWAY PLATFORM
          </span>
        </span>
      )}
    </Link>
  );
}
