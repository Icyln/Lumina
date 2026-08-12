import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Headphones, Leaf, NotebookPen, Quote } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";

const supports = [
  {
    number: "01",
    icon: BookOpen,
    title: "Read with room to notice",
    text: "Choose a Bible version, listen where audio is available, adjust the page, and move through Scripture without noise around the words.",
    color: "bg-brandSoft text-brand",
  },
  {
    number: "02",
    icon: NotebookPen,
    title: "Keep what meets you",
    text: "A highlight can become a note, a prayer, a question, or a verse to remember. Everything stays together in your private library.",
    color: "bg-blueSoft text-blue",
  },
  {
    number: "03",
    icon: Leaf,
    title: "Let a rhythm take root",
    text: "Gentle plans and honest progress help you return consistently. Missing a day never erases the growth already made.",
    color: "bg-purpleSoft text-purple",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-hidden bg-parchment">
      <PublicHeader />
      <main>
        <section className="relative border-b border-line">
          <div className="landing-grain absolute inset-0 opacity-30" aria-hidden="true" />
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.08fr_.92fr] lg:px-8 lg:pb-24 lg:pt-20">
            <div className="relative z-10">
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-brand">
                <Leaf size={15} /> A living reading practice
              </span>
              <h1 className="mt-7 max-w-3xl text-5xl font-bold leading-[1.04] tracking-[-0.04em] sm:text-[3.5rem] lg:text-[4rem]">
                Read slowly.
                <br />
                <span className="text-brand">Grow deeply.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-muted">
                Lumina is a private Scripture reading space where you can read, listen, reflect, remember, and notice
                the quiet growth taking root.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/register" className="btn-primary">
                  Begin your reading space <ArrowRight size={18} />
                </Link>
                <Link href="/login" className="btn-secondary">
                  I already have an account
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
                {["Private by design", "Three Bible versions", "Audio when licensed"].map((item) => (
                  <span key={item} className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-brand" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div
              className="relative min-h-[450px] sm:min-h-[540px]"
              aria-label="An editorial Scripture reading field with growing rice at its edge"
            >
              <div
                className="landing-field-lines absolute inset-4 rounded-[2rem] border border-[#CFE3D6] bg-brandSoft"
                aria-hidden="true"
              />
              <div className="absolute inset-x-8 top-12 rounded-[1.75rem] border border-line bg-paper p-7 shadow-card sm:inset-x-12 sm:top-16 sm:p-10">
                <div className="flex items-center justify-between border-b border-line pb-5">
                  <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand">
                    Morning field note
                  </span>
                  <span className="text-xs font-semibold text-subtle">John 15</span>
                </div>
                <blockquote className="mt-8 max-w-sm text-3xl font-bold leading-[1.25] tracking-[-0.025em] sm:text-[2.15rem]">
                  “Remain in me, and I in you.”
                </blockquote>
                <p className="mt-6 max-w-sm text-sm leading-6 text-muted">
                  One passage. One honest response. A rhythm you can return to without pressure.
                </p>
                <div className="mt-8 flex items-center gap-3 rounded-xl bg-blueSoft px-4 py-3 text-sm font-semibold text-blue">
                  <Headphones size={18} /> Listen while you read
                </div>
              </div>
              <div className="absolute inset-x-0 bottom-0 h-40 sm:h-48">
                <Image
                  src="/brand/lumina-paddy-growth.webp"
                  alt="Young green paddy shoots and a few golden rice heads symbolizing patient growth"
                  fill
                  priority
                  className="object-contain object-bottom"
                  sizes="(max-width: 1024px) 100vw, 46vw"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-[.82fr_1.18fr] lg:gap-20">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <p className="eyebrow">A practice, not a performance</p>
              <h2 className="mt-4 text-4xl font-bold leading-tight tracking-[-0.035em]">
                Made for the life happening around your reading.
              </h2>
              <p className="mt-5 text-base leading-7 text-muted">
                Lumina brings together the few things that help a reading habit become a lived one—without turning faith
                into a dashboard competition.
              </p>
              <div className="relative mt-9 h-72 overflow-hidden rounded-[1.75rem] border border-line bg-claySoft sm:h-80">
                <Image
                  src="/brand/lumina-growth-tree.webp"
                  alt="A young flourishing tree symbolizing steady spiritual growth"
                  fill
                  className="object-contain object-bottom"
                  sizes="(max-width: 1024px) 100vw, 36vw"
                />
              </div>
            </div>
            <div className="border-t border-line">
              {supports.map(({ number, icon: Icon, title, text, color }) => (
                <article key={number} className="grid gap-4 border-b border-line py-8 sm:grid-cols-[72px_1fr] sm:py-10">
                  <div className="flex items-center gap-3 sm:block">
                    <span className="text-xs font-extrabold tracking-[0.18em] text-clay">{number}</span>
                    <span className={`mt-0 grid size-11 place-items-center rounded-xl sm:mt-4 ${color}`}>
                      <Icon size={20} />
                    </span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h3>
                    <p className="mt-3 max-w-2xl text-base leading-7 text-muted">{text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden border-y border-[#315447] bg-navigation text-white">
          <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <div className="relative max-w-4xl lg:pr-72">
              <Quote className="text-gold" size={34} aria-hidden="true" />
              <blockquote className="mt-6 text-3xl font-bold leading-tight tracking-[-0.03em] sm:text-4xl">
                “Like a tree planted by streams of water, which yields its fruit in its season.”
              </blockquote>
              <p className="mt-5 inline-flex rounded-full border border-[#527064] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#DCE7E0]">
                Psalm 1:3 · World English Bible
              </p>
              <div className="mt-9 flex items-end gap-2 text-[#95B9A5]" aria-hidden="true">
                <Leaf className="-rotate-45" size={26} />
                <Leaf className="rotate-12" size={19} />
                <span className="mb-2 block h-px w-36 bg-gradient-to-r from-[#95B9A5] to-transparent" />
                <i className="mb-1 size-1.5 rounded-full bg-gold" />
                <i className="mb-3 size-1 rounded-full bg-gold" />
              </div>
            </div>
          </div>
          <div
            className="pointer-events-none absolute -right-16 bottom-0 top-0 hidden w-[430px] lg:block"
            aria-hidden="true"
          >
            <span className="absolute right-32 top-14 h-px w-28 rotate-[-18deg] bg-gold opacity-60" />
            <span className="absolute right-24 top-28 h-px w-36 rotate-[-5deg] bg-gold opacity-40" />
            <span className="absolute right-28 top-40 h-px w-24 rotate-[12deg] bg-gold opacity-30" />
            <Image
              src="/brand/lumina-white-dove.webp"
              alt=""
              fill
              className="object-contain object-center"
              sizes="430px"
            />
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="relative overflow-hidden rounded-[2rem] border border-line bg-paper px-6 py-12 shadow-card sm:px-10 lg:px-16 lg:py-16">
            <div
              className="absolute -right-12 -top-16 size-64 rounded-full border-[34px] border-brandSoft opacity-80"
              aria-hidden="true"
            />
            <div className="relative max-w-3xl">
              <p className="eyebrow">Your space is ready</p>
              <h2 className="mt-4 text-4xl font-bold tracking-[-0.035em]">
                Begin with one chapter and one honest response.
              </h2>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-muted">
                Choose a passage. Listen if you want. Save the line you need. Return tomorrow without guilt.
              </p>
              <Link href="/register" className="btn-primary mt-8">
                Create your free reading space <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-line bg-paper">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
          <div>
            <p className="text-lg font-bold text-brand">Lumina</p>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
              Lumina is a calm, private place to read Scripture, listen, reflect, and remember what matters.
            </p>
            <p className="mt-4 text-xs leading-5 text-subtle">
              Scripture services powered in part by{" "}
              <a
                className="font-semibold text-brand underline"
                href="https://api.bible"
                target="_blank"
                rel="noreferrer"
              >
                API.Bible
              </a>
              .
            </p>
          </div>
          <div>
            <h2 className="text-sm font-bold">Explore</h2>
            <nav className="mt-3 grid gap-2 text-sm text-muted">
              <Link href="/bible">Bible Reader</Link>
              <Link href="/plans">Plans</Link>
              <Link href="/journey">Journey Figures</Link>
              <Link href="/progress">Progress</Link>
            </nav>
          </div>
          <div>
            <h2 className="text-sm font-bold">Account</h2>
            <nav className="mt-3 grid gap-2 text-sm text-muted">
              <Link href="/login">Sign in</Link>
              <Link href="/register">Create account</Link>
            </nav>
          </div>
          <div>
            <h2 className="text-sm font-bold">Legal</h2>
            <nav className="mt-3 grid gap-2 text-sm text-muted">
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/terms">Terms of Use</Link>
              <Link href="/copyright">Bible translations</Link>
            </nav>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-subtle sm:flex-row sm:justify-between sm:px-6 lg:px-8">
            <span>© {new Date().getFullYear()} Lumina.</span>
            <span>Read · Reflect · Remember</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
