import { useEffect, useState, type ComponentType } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowDown,
  BookMarked,
  Check,
  Clock,
  FileText,
  FolderOpen,
  Globe,
  Lightbulb,
  ListChecks,
  Mail,
  Play,
  Receipt,
  Reply,
  ShieldCheck,
  Sparkles,
  Workflow,
  Wrench,
} from "lucide-react";
import Navigation from "@/components/Navigation";
import SimpleFooter from "@/components/SimpleFooter";
import SEO from "@/components/SEO";
import PeterImage from "@/assets/Peter.png";
import BenjiImage from "@/assets/Benji.png";
import { prices } from "@/lib/pricing";
import { trackEvent } from "@/lib/plausible";
import RegistrationForm from "@/features/ki-workshop/RegistrationForm";
import {
  PREVIEW_PARAM,
  PREVIEW_VALUE,
  REGISTRATION_OPEN,
  WORKSHOP,
  signUpClosed,
} from "@/features/ki-workshop/workshop";

// The workshop «KI sinnvoll nutzen», in German. The copy comes from the
// approved v4 deck and the LinkedIn post of 10 Nov 2026 (both in obAIa).
//
// Rules, keep them when editing:
// - Unlisted: noIndex here and in scripts/prerender-meta.mjs. Not in the
//   sitemap, llms.txt, navigation, footer or any other page. People reach it
//   only through the link.
// - Du-form, Swiss spelling (ss, «»). For people outside IT: no jargon.
// - Never use the internal name of our own AI setup on this page.
// - Only the numbers from the deck. No invented time savings.
// - Date, place, seats and cancellation terms live in
//   features/ki-workshop/workshop.ts, kept equal to what the edge functions
//   charge and mail (supabase/_shared/kiWorkshop.ts).
// - The sign-up form shows only while REGISTRATION_OPEN is on (or with
//   ?vorschau=anmeldung, for the test payment) and until the deadline
//   WORKSHOP.closesAtIso. Otherwise people write to us.

const PATH = "https://letpeople.work/ki-sinnvoll-nutzen/";
const MAIL = WORKSHOP.contact;
const MEETUP_URL = "https://youtu.be/9Hu0DwLBddE";
const WHEN_WHERE = `${WORKSHOP.dateLabel}, ${WORKSHOP.timeLabel}, ${WORKSHOP.placeShort}`;

const MAIL_SUBJECT = "KI sinnvoll nutzen: Ich bin interessiert";
const MAIL_BODY = [
  "Hallo Peter, hallo Benjamin",
  "",
  "ich interessiere mich für den Workshop «KI sinnvoll nutzen».",
  "",
  "Meine Rolle:",
  "Was mich im Alltag Zeit kostet:",
  "",
  "Viele Grüsse",
].join("\n");
const MAIL_URL = `mailto:${MAIL}?subject=${encodeURIComponent(MAIL_SUBJECT)}&body=${encodeURIComponent(MAIL_BODY)}`;

type Item = { title: string; text: string };
type IconItem = Item & { Icon: ComponentType<{ className?: string }> };

const HEARD = ["«Das ist etwas für die IT.»", "«Ich habe keine Ahnung, wo ich anfangen soll.»", "«Ich traue dem Ergebnis nicht.»"];
const LEARNED = [
  "Wer die eigene Arbeit kennt, kann KI heute für genau diese Arbeit einsetzen. Programmieren muss man dafür nicht können.",
  "Vertrauen in KI entsteht, wenn man selbst sieht, wo sie stimmt und wo sie danebenliegt.",
  "Der schwierigste Schritt ist der erste Versuch.",
];

const MEANING: IconItem[] = [
  {
    Icon: Clock,
    title: "Mehr Zeit",
    text: "Du gibst Routine an die KI ab: Protokolle, Antworten, Zusammenfassungen. So bleibt mehr Zeit für das, was wirklich zählt.",
  },
  {
    Icon: Sparkles,
    title: "Neue Möglichkeiten",
    text: "Du kannst Dinge, die bisher nicht gingen oder für die du jemanden gebraucht hast: eine eigene Website, eine Offerte im eigenen Design, eine Auswertung.",
  },
];

const FOR_YOU = [
  "du neugierig auf KI bist, egal in welcher Rolle.",
  "du denkst, du kannst das nicht. Genau dafür ist der Workshop gemacht.",
  "du KI ab und zu nutzt und mehr daraus machen willst.",
];

const EXAMPLES: (Item & { result: string })[] = [
  {
    title: "Entscheiden statt besprechen",
    text: "Die KI bereitet unsere Sitzungen vor: Was ist das Ziel, was müssen wir entscheiden? Danach liest sie die Aufnahme und macht daraus Entscheide, Aufgaben, E-Mails und Folien.",
    result: "Seit Mai: 48 Entscheide festgehalten, 133 Aufgaben erledigt.",
  },
  {
    title: "Buchhaltung ohne Treuhänder",
    text: "Die KI kennt unseren Kontenplan und schlägt jede Buchung vor. Wir buchen selbst.",
    result: "Etwa 30 Minuten pro Monat.",
  },
  {
    title: "Die Website selbst ändern",
    text: "Peter ist kein Entwickler und ändert unsere Website trotzdem selbst. Ohne Agentur, ohne Warten.",
    result: "Seit April: über 100 Änderungen an 37 Tagen.",
  },
];

const IDEA: Item[] = [
  {
    title: "Praxis zuerst",
    text: "Theorie gibt es, wenn du sie brauchst. Den grössten Teil der Zeit arbeitest du an deiner eigenen Aufgabe.",
  },
  {
    title: "Deine Arbeit, dein Thema",
    text: "Deine eigene Idee oder eine unserer Vorlagen. Daraus wird dein erster Versuch.",
  },
];

const STARTING_POINTS: IconItem[] = [
  { Icon: Lightbulb, title: "Deine eigene Idee", text: "Was dich im Alltag Zeit kostet oder was du schon lange machen wolltest." },
  { Icon: FileText, title: "Sitzungsprotokoll", text: "Aus deinen Notizen werden Entscheide und Aufgaben, mit Namen und Datum." },
  { Icon: ListChecks, title: "Team-Aufgaben nachverfolgen", text: "Die KI behält im Blick, was das Team beschlossen hat, und zeigt, was noch offen ist." },
  { Icon: Reply, title: "E-Mail-Antworten", text: "Vorschläge in deinem Ton, mit deiner Signatur. Du prüfst und schickst." },
  { Icon: Receipt, title: "Offerte aus Stichworten", text: "Du beschreibst, was der Kunde will. Heraus kommt eine fertige Offerte in deinem Design." },
  { Icon: Globe, title: "Eine einfache Website", text: "Eine eigene Seite für dich oder dein Projekt, die du selbst ändern kannst." },
];

const TOPICS: IconItem[] = [
  { Icon: Wrench, title: "Werkzeuge", text: "Welche KI-Werkzeuge es gibt, wofür sie taugen, und dein eigenes einrichten." },
  { Icon: FolderOpen, title: "Kontext", text: "Der KI deine Dateien, Projekte und Anweisungen geben, damit sie deine Arbeit kennt." },
  { Icon: BookMarked, title: "Skills", text: "Wiederkehrende Aufgaben als wiederverwendbare Anweisungen festhalten." },
  { Icon: Workflow, title: "Automatisieren", text: "Mail, Kalender und Ablage anbinden und Abläufe selbst laufen lassen." },
  { Icon: ShieldCheck, title: "Achtung", text: "Daten und Datenschutz: was hinein darf, was nicht, und wie du Ergebnisse prüfst." },
];

const STEPS: Item[] = [
  {
    title: "Vorgespräch",
    text: "Wir lernen dich kennen, finden deinen Startpunkt und richten alles ein, damit es vor Ort direkt losgeht.",
  },
  {
    title: "Halber Tag vor Ort",
    text: `${WORKSHOP.dateLabel}, ${WORKSHOP.timeLabel}, in der Flex Kalkbreite in Zürich. Den grössten Teil der Zeit arbeitest du an deiner eigenen Aufgabe.`,
  },
  {
    title: "Zwei Deep Dives",
    text: "Virtuell, je 60 bis 90 Minuten, den Rhythmus legt die Gruppe fest. Du erzählst, was funktioniert hat und wo du Unterstützung brauchst.",
  },
];

const TAKEAWAYS: Item[] = [
  { title: "Etwas Eigenes", text: "Einen ersten KI-Helfer für eine deiner Aufgaben, den du am nächsten Tag weiter nutzt." },
  { title: "Ein Gefühl dafür", text: "Was KI heute kann, und wo sie Fehler macht." },
  { title: "Einfache Regeln", text: "Wie du Ergebnisse prüfst und mit Daten sorgfältig umgehst." },
  { title: "«Ich kann das.»", text: "Die Erfahrung, es selbst gemacht zu haben." },
];

const TEAM = [
  {
    name: "Peter Zylka-Greger",
    photo: PeterImage,
    text: "Enablement Coach, kein Entwickler. Bringt die Business-Sicht ein. Erstellt mit KI Offerten, Auswertungen und Präsentationen und ändert unsere Website selbst.",
  },
  {
    name: "Benjamin Huser-Berta",
    photo: BenjiImage,
    text: "Software Engineer und Technical Agile Coach. Bringt die Engineering-Sicht ein: wie man sauber und sicher arbeitet, und wann ein erster Versuch mehr braucht. Entwickelt Lighthouse zusammen mit KI-Agents.",
  },
];

const INCLUDED = [
  "Ein Vorgespräch mit dir",
  `Ein halber Tag vor Ort: ${WHEN_WHERE}`,
  "2 virtuelle Deep Dives, je 60 bis 90 Minuten",
  "Eine kleine Gruppe, damit wir allen helfen können",
];

const nextSteps = (signUpHere: boolean) => [
  signUpHere ? "Melde dich hier an. Du zahlst direkt mit Karte oder TWINT, oder per Rechnung." : `Melde dich per Mail an ${MAIL}.`,
  "Im Vorgespräch finden wir deinen Startpunkt und richten alles ein.",
  `${WORKSHOP.dateLabel}, ${WORKSHOP.timeLabel}: der halbe Tag vor Ort in der Flex Kalkbreite.`,
  "Danach 2 virtuelle Deep Dives, den Rhythmus legt die Gruppe fest.",
];

const pill =
  "group inline-flex items-center justify-center gap-2 rounded-full px-8 py-4 text-base font-semibold no-underline transition-all duration-300 ease-out-expo";
const pillFirst = `${pill} bg-white text-primary shadow-medium hover:-translate-y-0.5 hover:shadow-glow`;
const pillSecond = `${pill} border border-white/30 text-primary-foreground hover:bg-white/10`;

const h2 = "text-3xl font-bold tracking-[-0.02em] text-balance text-foreground md:text-4xl";
const card = "rounded-2xl border border-border bg-card p-6";
const cardTitle = "mb-2 text-lg font-bold tracking-tight text-foreground";
const cardText = "text-base leading-relaxed text-foreground/75";
const iconDot = "mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary";

// Icon beside the text on phones, above it from sm up: six or five stacked
// cards with the icon on top made the page far too long on a phone.
const IconCard = ({ Icon, title, text }: IconItem) => (
  <div className="flex gap-4 rounded-2xl border border-border bg-card p-5 sm:block sm:p-6">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary sm:mb-4">
      <Icon className="h-5 w-5" />
    </span>
    <div>
      <h3 className="mb-1 text-lg font-bold tracking-tight text-foreground sm:mb-2">{title}</h3>
      <p className={cardText}>{text}</p>
    </div>
  </div>
);

const MailButton = ({ place, className }: { place: "hero" | "end"; className: string }) => (
  <a
    href={MAIL_URL}
    data-skip-autotrack
    onClick={() => trackEvent("KI workshop", { action: "mail-click", place })}
    className={className}
  >
    <Mail className="h-4 w-4" />
    Interesse anmelden
  </a>
);

const KiWorkshop = () => {
  // The site is English; this page tells browsers and screen readers it is German.
  useEffect(() => {
    const root = document.documentElement;
    const before = root.lang;
    root.lang = "de";
    return () => {
      root.lang = before;
    };
  }, []);

  // Back from Stripe: ?anmeldung=bezahlt or ?anmeldung=abgebrochen. The page
  // only thanks; the seat counts when the webhook has the payment.
  const [params] = useSearchParams();
  const status = params.get("anmeldung");
  const returned = status === "bezahlt" || status === "abgebrochen" ? status : null;
  // After the deadline the page goes back to the mail path; the server refuses the form then too.
  const [closed] = useState(() => signUpClosed(Date.now()));
  const formWanted = REGISTRATION_OPEN || params.get(PREVIEW_PARAM) === PREVIEW_VALUE || returned !== null;
  const signUpHere = formWanted && !closed;

  useEffect(() => {
    if (!returned) return;
    trackEvent("KI workshop", { action: returned === "bezahlt" ? "paid-return" : "cancel-return" });
    document.getElementById("anmelden")?.scrollIntoView?.();
  }, [returned]);

  return (
    <div className="min-h-screen bg-background antialiased">
      <SEO
        title="KI sinnvoll nutzen: Workshop ohne IT-Vorkenntnisse"
        description={`Workshop mit anschliessender Begleitung: Du setzt KI für deine eigene Arbeit ein, ganz ohne IT-Vorkenntnisse. Vorgespräch, ein halber Tag vor Ort am 5. Februar 2027 in Zürich, danach zwei virtuelle Deep Dives. Findet garantiert statt. ${prices.kiWorkshopPerPerson} pro Person.`}
        canonicalUrl={PATH}
        ogImage="https://letpeople.work/og/ki-sinnvoll-nutzen.jpg"
        ogImageAlt="KI sinnvoll nutzen. Mehr Zeit. Neue Möglichkeiten. Ein Workshop von LetPeopleWork."
        noIndex
      />
      <Navigation />

      <main>
        {/* ── Cover ── */}
        <section className="relative isolate overflow-hidden bg-gradient-hero pt-28 pb-14 md:pt-40 md:pb-24">
          <div className="absolute inset-0 hero-mesh" aria-hidden="true" />
          <div className="absolute inset-0 bg-grid-faint" aria-hidden="true" />
          <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <span className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-primary-foreground/80">
              Workshop mit anschliessender Begleitung
            </span>
            <h1 className="mb-6 text-5xl font-bold leading-[1.02] tracking-[-0.03em] text-balance text-primary-foreground md:text-7xl">
              KI sinnvoll nutzen.
            </h1>
            <p className="mx-auto mb-10 max-w-2xl text-xl leading-relaxed text-pretty text-primary-foreground/85 md:text-2xl/9">
              Mehr Zeit. Neue Möglichkeiten.
              <br />
              Ganz ohne IT-Vorkenntnisse.
            </p>
            <div className="flex flex-col justify-center gap-4 sm:flex-row">
              {signUpHere ? (
                <a
                  href="#anmelden"
                  onClick={() => trackEvent("KI workshop", { action: "hero-signup" })}
                  className={pillFirst}
                >
                  Jetzt anmelden
                </a>
              ) : (
                <MailButton place="hero" className={pillFirst} />
              )}
              <a href="#ablauf" className={pillSecond}>
                So läuft es
                <ArrowDown className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5" />
              </a>
            </div>
            <p className="mx-auto mt-8 max-w-xl text-sm leading-relaxed text-primary-foreground/85" data-testid="ki-hint">
              {WHEN_WHERE}. {prices.kiWorkshopPerPerson} pro Person, {WORKSHOP.seats} Plätze. {WORKSHOP.guarantee}
            </p>
            <p className="mt-4 text-sm text-primary-foreground/70">
              Mit Peter Zylka-Greger und Benjamin Huser-Berta
            </p>
          </div>
        </section>

        {/* ── Alle reden über KI ── */}
        <section className="bg-background py-14 md:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2 className={`mb-10 text-center ${h2}`}>
              Alle reden über KI. Wenige nutzen sie für ihre eigene Arbeit.
            </h2>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-border bg-card p-7">
                <h3 className="mb-5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Was wir oft hören
                </h3>
                <ul className="space-y-4">
                  {HEARD.map((line) => (
                    <li key={line} className="text-lg text-foreground/80">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border-2 border-primary/40 bg-accent/40 p-7 shadow-soft">
                <h3 className="mb-5 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                  Was wir selbst erlebt haben
                </h3>
                <ul className="space-y-4">
                  {LEARNED.map((line) => (
                    <li key={line} className="text-lg font-medium text-foreground">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ── Was heisst sinnvoll ── */}
        <section className="border-y border-border/60 bg-gradient-subtle py-14 md:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2 className={`mb-10 text-center ${h2}`}>Was heisst «sinnvoll»?</h2>
            <div className="grid gap-6 md:grid-cols-2">
              {MEANING.map(({ Icon, title, text }) => (
                <div key={title} className="rounded-2xl border border-border bg-card p-7">
                  <span className={iconDot}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mb-2 text-2xl font-bold tracking-tight text-foreground">{title}</h3>
                  <p className={cardText}>{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Für wen es passt ── */}
        <section className="bg-background py-14 md:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2 className={`mb-10 text-center ${h2}`}>Für wen es passt</h2>
            <div className="grid gap-6 md:grid-cols-[3fr_2fr]">
              <div className={card}>
                <h3 className={cardTitle}>Für dich, wenn …</h3>
                <ul className="space-y-3">
                  {FOR_YOU.map((line) => (
                    <li key={line} className={`flex gap-3 ${cardText}`}>
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 text-lg font-semibold text-foreground" data-testid="ki-ready">
                  Du brauchst keine IT-Kenntnisse. Wenn du E-Mails schreibst und Excel öffnest, bist du bereit.
                </p>
              </div>
              <div className={card}>
                <h3 className={cardTitle}>Was du mitbringst</h3>
                <p className={`mb-3 ${cardText}`}>
                  Interesse an KI und Lust, sie an deiner eigenen Arbeit auszuprobieren.
                </p>
                <p className={cardText}>Alles andere klären wir im Vorgespräch gemeinsam, auch die Technik.</p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Drei Beispiele ── */}
        <section className="border-y border-border/60 bg-gradient-subtle py-14 md:py-24">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <h2 className={`mb-10 text-center ${h2}`}>Drei Beispiele aus unserem Alltag</h2>
            <div className="grid gap-6 md:grid-cols-3">
              {EXAMPLES.map((example) => (
                <div key={example.title} className={`flex flex-col ${card}`}>
                  <h3 className={cardTitle}>{example.title}</h3>
                  <p className={`mb-5 flex-1 ${cardText}`}>{example.text}</p>
                  <p className="border-t border-border pt-4 text-base font-semibold text-primary">{example.result}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Die Idee und dein Startpunkt ── */}
        <section className="bg-background py-14 md:py-24">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto mb-10 max-w-3xl text-center">
              <h2 className={`mb-4 ${h2}`}>Die Idee: mehr als ein Chat</h2>
              <p className="text-lg leading-relaxed text-pretty text-muted-foreground">
                Die meisten nutzen KI als Chat: Frage rein, Antwort raus. Du gehst einen Schritt weiter und richtest
                dir einen Helfer ein, der deine Arbeit kennt und dir jede Woche Zeit spart.
              </p>
            </div>
            <div className="mx-auto mb-16 grid max-w-4xl gap-6 md:grid-cols-2">
              {IDEA.map((item) => (
                <div key={item.title} className="rounded-2xl border-2 border-primary/40 bg-accent/40 p-6">
                  <h3 className={cardTitle}>{item.title}</h3>
                  <p className={cardText}>{item.text}</p>
                </div>
              ))}
            </div>

            <div className="mx-auto mb-10 max-w-3xl text-center">
              <h2 className={`mb-4 ${h2}`}>Dein Startpunkt</h2>
              <p className="text-lg leading-relaxed text-pretty text-muted-foreground">
                Du hast eine Idee? Bring sie mit. Noch keine? Wähle eine Vorlage und mach sie zu deiner. Im
                Vorgespräch finden wir gemeinsam, was für dich passt.
              </p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {STARTING_POINTS.map((item) => (
                <IconCard key={item.title} {...item} />
              ))}
            </div>
          </div>
        </section>

        {/* ── Was wir gemeinsam anpacken ── */}
        <section className="border-y border-border/60 bg-gradient-subtle py-14 md:py-24">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto mb-10 max-w-3xl text-center">
              <h2 className={`mb-4 ${h2}`}>Was wir gemeinsam anpacken</h2>
              <p className="text-lg leading-relaxed text-pretty text-muted-foreground">
                Fünf Themen, alle zum Anfassen. Was wir wann vertiefen, richten wir nach der Gruppe.
              </p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {TOPICS.map((item) => (
                <IconCard key={item.title} {...item} />
              ))}
            </div>
          </div>
        </section>

        {/* ── So läuft es ── */}
        <section id="ablauf" className="scroll-mt-24 bg-background py-14 md:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2 className={`mb-10 text-center ${h2}`}>So läuft es: drei Schritte</h2>
            <ol className="space-y-5">
              {STEPS.map((step, i) => (
                <li key={step.title} className={`flex gap-5 ${card}`}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className={cardTitle}>{step.title}</h3>
                    <p className={cardText}>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ── Was du mitnimmst ── */}
        <section className="border-y border-border/60 bg-gradient-subtle py-14 md:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2 className={`mb-10 text-center ${h2}`}>Was du am Ende mitnimmst</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              {TAKEAWAYS.map((item) => (
                <div key={item.title} className={card}>
                  <h3 className={cardTitle}>{item.title}</h3>
                  <p className={cardText}>{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Wer wir sind ── */}
        <section className="bg-background py-14 md:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2 className={`mb-10 text-center ${h2}`}>Wer wir sind</h2>
            <div className="grid gap-6 md:grid-cols-2">
              {TEAM.map((person) => (
                <div key={person.name} className={card}>
                  <div className="mb-4 flex items-center gap-4">
                    <img
                      src={person.photo}
                      alt={person.name}
                      loading="lazy"
                      className="h-16 w-16 rounded-full border-2 border-primary/20 object-cover"
                    />
                    <h3 className="text-lg font-bold tracking-tight text-foreground">{person.name}</h3>
                  </div>
                  <p className={cardText}>{person.text}</p>
                </div>
              ))}
            </div>
            <p className="mx-auto mt-8 max-w-2xl text-center text-lg leading-relaxed text-pretty text-foreground">
              <span className="font-semibold">LetPeopleWork:</span> Zwei Gründer aus Zürich. Wir führen unsere
              eigene Firma mit KI und zeigen, was davon im Alltag funktioniert und was nicht.
            </p>
          </div>
        </section>

        {/* ── Anmelden: Preis, Abmeldung, Formular ── */}
        <section id="anmelden" className="relative isolate scroll-mt-20 overflow-hidden bg-gradient-hero py-14 md:py-24">
          <div className="absolute inset-0 hero-mesh" aria-hidden="true" />
          <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 text-center text-primary-foreground">
              <h2 className="mb-3 text-3xl font-bold tracking-[-0.02em] text-balance md:text-4xl">
                {signUpHere ? "Anmelden" : "Nächster Schritt"}
              </h2>
              <p className="text-lg text-pretty text-primary-foreground/85" data-testid="ki-when">
                {WHEN_WHERE}. {WORKSHOP.seats} Plätze. {WORKSHOP.guarantee}
                {signUpHere && ` Anmeldung bis ${WORKSHOP.closesLabel}.`}
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl bg-white p-7 shadow-medium" data-testid="ki-price">
                <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                  Preis und Rahmen
                </h3>
                <p className="mb-1 text-sm text-muted-foreground">Erste Durchführung</p>
                <p className="text-5xl font-bold tracking-[-0.03em] text-foreground">{prices.kiWorkshopPerPerson}</p>
                <p className="mb-6 text-base text-muted-foreground">pro Person</p>
                <h4 className="mb-3 text-base font-bold text-foreground">Darin enthalten</h4>
                <ul className="space-y-2.5">
                  {INCLUDED.map((line) => (
                    <li key={line} className="flex gap-3 text-base leading-relaxed text-foreground/80">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <h4 className="mt-6 mb-3 text-base font-bold text-foreground">Abmeldung</h4>
                <ul className="space-y-2.5" data-testid="ki-cancellation">
                  {WORKSHOP.cancellation.map((line) => (
                    <li key={line} className="flex gap-3 text-sm leading-relaxed text-foreground/75">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/60" aria-hidden="true" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {returned === "bezahlt" ? (
                <div className="rounded-2xl bg-white p-7 shadow-medium" role="status" data-testid="ki-paid">
                  <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="h-6 w-6" />
                  </span>
                  <h3 className="mb-3 text-2xl font-bold tracking-tight text-foreground">Danke für deine Anmeldung!</h3>
                  <p className={`mb-4 ${cardText}`}>
                    Sobald Stripe uns die Zahlung meldet, bekommst du eine Bestätigung per E-Mail. Kommt in den
                    nächsten Minuten keine, schau im Spam-Ordner nach oder schreib uns an {MAIL}.
                  </p>
                  <p className={cardText}>Wir melden uns danach für das Vorgespräch.</p>
                </div>
              ) : signUpHere ? (
                <div className="relative rounded-2xl bg-white p-7 shadow-medium" data-testid="ki-signup">
                  <h3 className="mb-4 text-2xl font-bold tracking-tight text-foreground">Dein Platz</h3>
                  {returned === "abgebrochen" && (
                    <p className="mb-4 rounded-lg bg-accent px-4 py-3 text-sm text-foreground" role="status">
                      Die Zahlung wurde abgebrochen, du bist noch nicht angemeldet. Du kannst es hier nochmals
                      versuchen.
                    </p>
                  )}
                  <RegistrationForm />
                </div>
              ) : (
                <div className="rounded-2xl border border-white/20 bg-white/10 p-7 text-primary-foreground">
                  {formWanted && closed && (
                    <p className="mb-5 text-base font-semibold" role="status" data-testid="ki-closed">
                      Die Anmeldung über die Seite ist geschlossen. Möchtest du trotzdem dabei sein? Schreib uns.
                    </p>
                  )}
                  <ol className="mb-6 space-y-3">
                    {nextSteps(false).map((line, i) => (
                      <li key={line} className="flex gap-3 text-base leading-relaxed text-primary-foreground/90">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-semibold">
                          {i + 1}
                        </span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ol>
                  <MailButton place="end" className={`${pillFirst} w-full sm:w-auto`} />
                </div>
              )}
            </div>
            {signUpHere && (
              <div className="mt-6 rounded-2xl border border-white/20 bg-white/10 p-7 text-primary-foreground">
                <h3 className="mb-4 text-lg font-bold">So geht es weiter</h3>
                <ol className="grid gap-3 md:grid-cols-2">
                  {nextSteps(true).map((line, i) => (
                    <li key={line} className="flex gap-3 text-base leading-relaxed text-primary-foreground/90">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-semibold">
                        {i + 1}
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            <p className="mt-8 text-center text-sm text-primary-foreground/80">
              <Play className="mr-1.5 inline h-4 w-4 align-[-3px]" />
              So arbeiten wir selbst mit KI:{" "}
              <a
                href={MEETUP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-foreground underline underline-offset-4"
              >
                Meetup-Aufzeichnung (Englisch)
              </a>
            </p>
          </div>
        </section>
      </main>

      <SimpleFooter />
    </div>
  );
};

export default KiWorkshop;
