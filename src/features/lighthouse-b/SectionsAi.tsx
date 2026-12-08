import { useEffect, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import Grain from "@/features/beam/Grain";
import { BEAM, BUTTON_LIGHT, CARD_NIGHT, MIST, NIGHT_DOWN, PAPER, glow, gradientText } from "@/features/beam/light";
import {
  AI_SETUP_GUIDE_URL,
  CLIENTS_RELEASE_URL,
  MCP_CONFIG_EXAMPLE,
  agentSkills,
} from "@/features/lighthouse-page/pageData";
import { trackDownload } from "@/lib/plausible";

// Lighthouse page B: how an AI assistant connects to Lighthouse. The words,
// the package names and the downloads are those of page A; the skills and the
// config example come from the same module.
//
// The three ways to connect are always open. The config example, the MCPB
// bundle and the agent skills are one click away, under "Setup details"
// (Peter, 8 Dec 2026: "Lieber lean halten", and his choice of "trial first and
// fold"). Open, this block was 4.7 screens of a phone. Nothing is taken away:
// the details stay in the page, so a search in the page finds them, and a
// visitor who comes on the link #lighthouse-ai (the AI page sends people
// there) gets them open. The three labels of the fold are new words.

const AI_SECTION_ID = "lighthouse-ai";
const cameForAi = () => typeof window !== "undefined" && window.location.hash === `#${AI_SECTION_ID}`;

const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const CODE_STYLE = { fontFamily: MONO, background: "rgba(0,0,0,0.38)", color: "#cfe9df" } as const;
const NIGHT_LINK = "inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4";

const METHODS = [
  {
    label: "CLI",
    title: "Shell & Scripts",
    text: <>Use the Lighthouse CLI in shell scripts, CI jobs, or any terminal-capable agent. Outputs JSON for easy integration with existing pipelines.</>,
    code: "npm install -g @letpeoplework/lighthouse-cli",
  },
  {
    label: "MCP stdio · Most Popular",
    title: "Local AI Clients",
    text: (
      <>
        Connect VS Code, GitHub Copilot, Claude Code, or any local AI tool via the MCP stdio package. Or drop the{" "}
        <span style={{ fontFamily: MONO, color: BEAM }}>.mcpb</span> bundle directly into your client, no npm required.
      </>
    ),
    code: "@letpeoplework/lighthouse-mcp-stdio",
    lit: true,
  },
  {
    label: "MCP HTTP",
    title: "Shared & Hosted",
    text: (
      <>
        Run the HTTP server for shared team setups, container deployments, or remote development environments. Exposes a standard{" "}
        <span style={{ fontFamily: MONO, color: BEAM }}>/mcp</span> endpoint.
      </>
    ),
    code: "@letpeoplework/lighthouse-mcp-http",
  },
];

const LIT_NIGHT = {
  background: "linear-gradient(160deg, rgba(157,194,187,0.28) 0%, rgba(157,194,187,0.1) 100%)",
  border: "1px solid rgba(157,194,187,0.55)",
  boxShadow: "0 0 60px -18px rgba(157,194,187,0.55)",
} as const;

export const AiBandLb = () => {
  const [detailsOpen, setDetailsOpen] = useState(cameForAi);
  // Also for a link to #lighthouse-ai that is followed on this page.
  useEffect(() => {
    const openForLink = () => {
      if (cameForAi()) setDetailsOpen(true);
    };
    window.addEventListener("hashchange", openForLink);
    return () => window.removeEventListener("hashchange", openForLink);
  }, []);

  return (
  <section
    id={AI_SECTION_ID}
    aria-labelledby="lb-ai"
    className="hb-night hb-night-rise"
    style={{ background: `${glow("0% 0%", "820px 620px", "47,86,71", 0.7)}, ${NIGHT_DOWN}` }}
    data-testid="lighthouse-b-ai"
  >
    <Grain id="lb-grain-ai" />
    <div className="hb-wrap relative pb-20 pt-[calc(var(--slant)+64px)] lg:pb-[120px] lg:pt-[calc(var(--slant)+110px)]">
      <p className="hb-eyebrow" style={{ color: BEAM }}>
        AI Integration
      </p>
      <div className="mt-3 grid gap-7 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-16">
        <h2 id="lb-ai" className="hb-display hb-h2">
          Connect your{" "}
          <span className="inline-block" style={gradientText(`linear-gradient(90deg, ${PAPER} 0%, ${BEAM} 100%)`)}>
            AI assistant
          </span>
        </h2>
        <p className="m-0 text-lg leading-[1.55] lg:pt-2" style={{ color: MIST }}>
          Lighthouse exposes your flow data through three integration points. Pick the one that fits your setup. Works with any AI that supports tool calling. No vendor lock-in.
        </p>
      </div>

      {/* Three ways to connect */}
      <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3 lg:mt-16">
        {METHODS.map((method) => (
          <div key={method.label} className="flex min-w-0 flex-col rounded-[22px] p-6" style={method.lit ? LIT_NIGHT : CARD_NIGHT}>
            <p className="hb-eyebrow" style={{ color: BEAM, fontSize: 12 }}>
              {method.label}
            </p>
            <h3 className="hb-display m-0 mt-3 text-[28px] leading-[1.05]">{method.title}</h3>
            <p className="m-0 mb-5 mt-3 flex-1 text-[15px] leading-[1.55]" style={{ color: MIST }}>
              {method.text}
            </p>
            <code className="block overflow-x-auto rounded-xl px-3 py-2.5 text-xs" style={CODE_STYLE}>
              {method.code}
            </code>
          </div>
        ))}
      </div>

      <details className="mt-5" open={detailsOpen} onToggle={(event) => setDetailsOpen(event.currentTarget.open)} data-testid="lighthouse-b-ai-details">
        <summary
          className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 rounded-[22px] px-6 py-4 [&::-webkit-details-marker]:hidden"
          style={CARD_NIGHT}
        >
          <span>
            <span className="block text-lg font-bold leading-tight">Setup details</span>
            <span className="mt-1 block text-[15px] leading-[1.45]" style={{ color: MIST }}>
              A config example, the MCPB bundle and the agent skills.
            </span>
          </span>
          <span className="flex flex-none items-center gap-1.5 text-sm font-semibold" style={{ color: BEAM }}>
            {detailsOpen ? "Hide" : "Show"}
            <ChevronDown className={`h-5 w-5 transition-transform motion-reduce:transition-none ${detailsOpen ? "rotate-180" : ""}`} aria-hidden="true" />
          </span>
        </summary>

      {/* One column on a phone: `grid-cols-1` and `min-w-0` keep the code box
          from making the column wider than the screen; the code scrolls. */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-5">
          {/* The config example */}
          <div className="overflow-hidden rounded-[22px]" style={{ background: "rgba(0,0,0,0.42)", border: CARD_NIGHT.border }}>
            <p className="m-0 border-b px-5 py-3 text-xs" style={{ fontFamily: MONO, color: "rgba(244,242,234,0.6)", borderColor: "rgba(157,194,187,0.2)" }}>
              .vscode/mcp.json
            </p>
            <pre className="m-0 overflow-x-auto p-5 text-xs leading-relaxed" style={{ fontFamily: MONO, color: "#cfe9df" }}>
              {MCP_CONFIG_EXAMPLE}
            </pre>
          </div>

          <div className="rounded-[22px] p-6" style={CARD_NIGHT}>
            <h3 className="m-0 text-lg font-bold leading-tight">MCPB Bundle</h3>
            <p className="m-0 mt-2 text-[15px] leading-[1.55]" style={{ color: MIST }}>
              A single-file bundle for clients that support the MCPB format. No npm install, no configuration. Just drop it in and connect.
            </p>
            <a
              href={`${CLIENTS_RELEASE_URL}/lighthouse-mcp-stdio.mcpb`}
              onClick={() => trackDownload({ edition: "ai-mcpb", format: "mcpb", source: "ai-integration" })}
              data-skip-autotrack
              className={`${NIGHT_LINK} mt-2`}
              style={{ color: BEAM }}
            >
              Download lighthouse-mcp-stdio.mcpb
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Agent skills */}
        <div className="min-w-0 rounded-[22px] p-6" style={CARD_NIGHT}>
          <h3 className="m-0 text-lg font-bold leading-tight">Agent Skills</h3>
          <p className="m-0 mt-2 text-[15px] leading-[1.55]" style={{ color: MIST }}>
            Teach your AI agent to work with Lighthouse. Drop them into Claude Code, VS Code, or any skill-compatible agent.
          </p>
          <p className="m-0 mt-3 text-[15px] leading-[1.55]" style={{ color: MIST }}>
            Use Claude Code or VS Code with GitHub Copilot, or another assistant that supports the MCP Skills extension? Connect the Lighthouse MCP server and all skills come with it, always matching your server version. For other assistants, download the zips below.
          </p>
          <ul className="m-0 mt-6 list-none space-y-5 p-0">
            {agentSkills.map((skill) => (
              <li key={skill.zip}>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold">{skill.name}</span>
                  {!skill.released && (
                    <span className="rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ borderColor: "rgba(244,242,234,0.4)" }}>
                      Coming soon
                    </span>
                  )}
                </div>
                <p className="m-0 mt-1 text-[15px] leading-[1.55]" style={{ color: MIST }}>
                  {skill.description}
                </p>
                {skill.released && (
                  <a
                    href={`${CLIENTS_RELEASE_URL}/${skill.zip}`}
                    onClick={() => trackDownload({ edition: skill.edition, format: "zip", source: "ai-integration" })}
                    data-skip-autotrack
                    className={NIGHT_LINK}
                    style={{ color: BEAM }}
                  >
                    Download {skill.zip}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
      </details>

      <div className="mt-12 text-center">
        <a href={AI_SETUP_GUIDE_URL} target="_blank" rel="noopener noreferrer" className="hb-pill group" style={BUTTON_LIGHT}>
          Full setup guide
          <ArrowRight className="ml-2 h-[18px] w-[18px] transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
        </a>
      </div>
    </div>
  </section>
  );
};
