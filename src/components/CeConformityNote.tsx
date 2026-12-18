import { LIGHTHOUSE_DECLARATION_OF_CONFORMITY_URL } from "@/lib/lighthouseDownloads";

/**
 * The CE marking for Lighthouse, on the website that accompanies the software
 * (CRA Art. 30: for software the mark may sit on the EU Declaration of
 * Conformity or on the accompanying website, easy and direct to reach).
 * Placed next to the downloads so it is seen where the software is obtained.
 */
export const CeMark = ({ className }: { className?: string }) => (
	// Two half rings ("C" and "E") built from circles of equal size, as the CE
	// marking is constructed; the E carries a shorter middle bar.
	<svg
		viewBox="0 0 110 100"
		className={className}
		role="img"
		aria-label="CE marking"
		fill="currentColor"
	>
		<path d="M50 0 A50 50 0 0 0 50 100 L50 88 A38 38 0 0 1 50 12 Z" />
		<path d="M110 0 A50 50 0 0 0 110 100 L110 88 A38 38 0 0 1 110 12 Z" />
		<rect x="66" y="44" width="38" height="12" />
	</svg>
);

const CeConformityNote = () => (
	<p
		className="mt-6 flex items-center justify-center gap-3 text-xs text-muted-foreground"
		data-testid="ce-conformity-note"
	>
		<CeMark className="h-6 w-auto text-foreground" />
		<span>
			Lighthouse conforms to EU Regulation 2024/2847 (Cyber Resilience Act).{" "}
			<a
				href={LIGHTHOUSE_DECLARATION_OF_CONFORMITY_URL}
				target="_blank"
				rel="noopener noreferrer"
				className="underline underline-offset-4 hover:text-foreground"
			>
				EU Declaration of Conformity
			</a>
		</span>
	</p>
);

export default CeConformityNote;
