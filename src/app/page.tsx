import Link from "next/link";
import { Brand } from "@/components/brand";

const features = [
  {
    number: "01",
    title: "Multi WhatsApp Instance",
    description: "Kelola beberapa koneksi WhatsApp dari satu dashboard terpusat.",
    icon: "▦",
  },
  {
    number: "02",
    title: "Integrasi REST API",
    description: "Hubungkan WhatsApp dengan CRM, ERP, website, dan aplikasi bisnis Anda.",
    icon: "{ }",
  },
  {
    number: "03",
    title: "Manajemen API Key",
    description: "Kelola kredensial akses untuk setiap integrasi aplikasi dengan lebih terstruktur.",
    icon: "⌘",
  },
  {
    number: "04",
    title: "Webhook Integration",
    description: "Terima notifikasi peristiwa WhatsApp secara otomatis ke sistem Anda.",
    icon: "⇄",
  },
  {
    number: "05",
    title: "Monitoring Koneksi",
    description: "Pantau status koneksi dan kondisi setiap instance WhatsApp.",
    icon: "◉",
  },
  {
    number: "06",
    title: "Pengelolaan Terpusat",
    description: "Atur akun, instance, dan integrasi melalui satu platform.",
    icon: "▤",
  },
];

const steps = [
  ["01", "Hubungkan WhatsApp", "Buat instance dan hubungkan nomor WhatsApp melalui proses pairing."],
  ["02", "Integrasikan API", "Gunakan API key untuk menghubungkan aplikasi bisnis Anda."],
  ["03", "Mulai Otomatisasi", "Kirim dan terima pesan WhatsApp melalui sistem yang terintegrasi."],
];

const useCases = [
  ["Sales & Marketing", "Komunikasi prospek dan tindak lanjut pelanggan."],
  ["CRM & Customer Service", "Integrasi percakapan dengan sistem pengelolaan pelanggan."],
  ["Notifikasi Bisnis", "Kirim pemberitahuan transaksi, pesanan, dan aktivitas sistem."],
  ["Aplikasi Internal", "Hubungkan WhatsApp dengan ERP, HRIS, dan aplikasi operasional."],
];

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center">
      <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-[#159447]">
        {eyebrow}
      </p>
      <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
        {title}
      </h2>
      <p className="mt-4 text-base leading-7 text-slate-600">{description}</p>
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-white text-slate-800">
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 lg:px-8">
          <Brand />
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#fitur" className="transition hover:text-[#159447]">Fitur</a>
            <a href="#cara-kerja" className="transition hover:text-[#159447]">Cara Kerja</a>
            <a href="#penggunaan" className="transition hover:text-[#159447]">Penggunaan</a>
          </nav>
          <Link
            href="/login"
            className="rounded-xl bg-[#25D366] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1db954]"
          >
            Masuk Dashboard <span aria-hidden="true">→</span>
          </Link>
        </div>
      </header>

      <section className="relative bg-gradient-to-br from-[#f1fff6] via-white to-[#f6fbf8]">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#25D366]/10 blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 md:py-28 lg:grid-cols-2 lg:px-8">
          <div className="relative z-10">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#bcebd0] bg-white px-4 py-2 text-xs font-semibold text-[#168b45] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-[#25D366]" />
              Platform WhatsApp Gateway untuk Bisnis
            </div>
            <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.13] tracking-tight text-slate-950 sm:text-5xl lg:text-[58px]">
              Satu Gateway,
              <span className="block text-[#159447]">Banyak Kemungkinan.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              Hubungkan WhatsApp dengan aplikasi bisnis Anda melalui satu platform.
              Kelola koneksi, integrasi API, dan komunikasi secara lebih terstruktur.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-7 py-4 font-bold text-white shadow-lg shadow-green-200 transition hover:-translate-y-0.5 hover:bg-[#1db954]"
              >
                Mulai Kelola Gateway <span>→</span>
              </Link>
              <a
                href="#fitur"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-7 py-4 font-semibold text-slate-700 transition hover:border-[#25D366] hover:text-[#168b45]"
              >
                Pelajari Fitur
              </a>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-500">
              <span>✓ Pengelolaan terpusat</span>
              <span>✓ Integrasi API</span>
              <span>✓ Multi instance</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -inset-5 rounded-[2rem] bg-[#25D366]/10 blur-2xl" />
            <div className="relative rounded-3xl border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-200/70 sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-5">
                <div className="flex items-center gap-3">
                  <Brand compact />
                  <div>
                    <p className="font-bold text-slate-900">Gateway Overview</p>
                    <p className="text-xs text-slate-500">Panel pengelolaan WhasLap</p>
                  </div>
                </div>
                <span className="rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">Platform</span>
              </div>

              <div className="grid grid-cols-2 gap-3 py-5">
                <div className="rounded-2xl bg-[#f2fbf5] p-4">
                  <p className="text-xs text-slate-500">WhatsApp Instance</p>
                  <p className="mt-2 text-3xl font-extrabold text-slate-900">01</p>
                  <p className="mt-1 text-xs text-[#159447]">Pengelolaan terpusat</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Integrasi API</p>
                  <p className="mt-2 text-3xl font-extrabold text-slate-900">API</p>
                  <p className="mt-1 text-xs text-slate-500">Siap diintegrasikan</p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 p-4">
                <div className="mb-4 flex items-center justify-between">
                  <p className="font-bold text-slate-800">Ilustrasi koneksi</p>
                  <span className="text-xs text-slate-400">Alur integrasi</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-1 flex-col items-center gap-2 rounded-xl bg-slate-50 p-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-xl shadow-sm">💻</span>
                    <span className="text-center text-[11px] font-semibold text-slate-600">Aplikasi Bisnis</span>
                  </div>
                  <span className="text-lg font-bold text-[#25D366]">↔</span>
                  <div className="flex flex-1 flex-col items-center gap-2 rounded-xl bg-[#effbf3] p-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#25D366] text-xl text-white">W</span>
                    <span className="text-center text-[11px] font-semibold text-[#168b45]">WhasLap API</span>
                  </div>
                  <span className="text-lg font-bold text-[#25D366]">↔</span>
                  <div className="flex flex-1 flex-col items-center gap-2 rounded-xl bg-slate-50 p-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-xl shadow-sm">📱</span>
                    <span className="text-center text-[11px] font-semibold text-slate-600">WhatsApp</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-[#159447]">✓</span>
                <div>
                  <p className="text-sm font-semibold text-slate-800">Satu platform untuk integrasi</p>
                  <p className="text-xs text-slate-500">Kelola koneksi melalui dashboard WhasLap</p>
                </div>
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-slate-400">Ilustrasi antarmuka platform</p>
          </div>
        </div>
      </section>

      <section id="fitur" className="scroll-mt-24 px-5 py-20 md:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Fitur Platform"
            title="Infrastruktur WhatsApp dalam Satu Tempat"
            description="WhasLap membantu Anda mengelola koneksi WhatsApp dan menghubungkannya dengan berbagai kebutuhan aplikasi bisnis."
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <article key={feature.number} className="group rounded-2xl border border-slate-200 bg-white p-7 transition hover:-translate-y-1 hover:border-[#bcebd0] hover:shadow-xl hover:shadow-green-900/5">
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#effbf3] text-xl font-bold text-[#159447]">{feature.icon}</span>
                  <span className="text-xs font-bold tracking-widest text-slate-300">{feature.number}</span>
                </div>
                <h3 className="mt-6 text-lg font-bold text-slate-900">{feature.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">{feature.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="cara-kerja" className="scroll-mt-24 bg-[#f5faf7] px-5 py-20 md:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Cara Kerja"
            title="Mulai Integrasi dalam Tiga Langkah"
            description="Alur sederhana untuk menghubungkan nomor WhatsApp dengan aplikasi yang Anda gunakan."
          />
          <div className="grid gap-6 md:grid-cols-3">
            {steps.map(([number, title, description]) => (
              <article key={number} className="rounded-2xl border border-white bg-white p-7 shadow-sm">
                <span className="text-4xl font-extrabold text-[#25D366]">{number}</span>
                <h3 className="mt-5 text-lg font-bold text-slate-900">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="penggunaan" className="scroll-mt-24 px-5 py-20 md:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Use Cases"
            title="Satu Koneksi, Beragam Kebutuhan Bisnis"
            description="Manfaatkan integrasi WhatsApp untuk mendukung proses komunikasi di berbagai bagian bisnis."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {useCases.map(([title, description]) => (
              <div key={title} className="flex gap-4 rounded-2xl border border-slate-200 p-6">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#effbf3] text-xl text-[#159447]">✓</span>
                <div>
                  <h3 className="font-bold text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-20">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-[#075e35] px-7 py-14 text-center text-white md:px-14 md:py-16">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-green-200">Mulai Sekarang</p>
          <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-extrabold tracking-tight md:text-4xl">
            Siap Menghubungkan WhatsApp dengan Bisnis Anda?
          </h2>
          <p className="mx-auto mt-4 max-w-xl leading-7 text-green-100">
            Kelola koneksi dan integrasi WhatsApp melalui satu platform yang terstruktur.
          </p>
          <Link href="/login" className="mt-8 inline-flex rounded-xl bg-white px-7 py-4 font-bold text-[#075e35] transition hover:bg-green-50">
            Masuk ke WhasLap <span className="ml-2">→</span>
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-100 bg-white px-5 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <Brand />
          <p className="text-center text-xs text-slate-500">
            © 2026 WhasLap. Platform integrasi WhatsApp untuk bisnis.
          </p>
        </div>
      </footer>
    </main>
  );
}
