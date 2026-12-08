import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { LICENSE_TERMS } from "./pageData";
import type { LighthousePage } from "./useLighthousePage";

type LicenseDetailsProps = Pick<
	LighthousePage,
	"showLicenseDetails" | "setShowLicenseDetails" | "openLegal"
>;

// The key license terms, folded away next to the purchase form, with the way
// to the full Terms & Conditions. The same in both designs of the page.
const LicenseDetails = ({
	showLicenseDetails,
	setShowLicenseDetails,
	openLegal,
}: LicenseDetailsProps) => (
	<Collapsible
		open={showLicenseDetails}
		onOpenChange={setShowLicenseDetails}
	>
		<CollapsibleTrigger asChild>
			<Button variant="outline" size="sm" className="mb-4">
				License Details
				{showLicenseDetails ? (
					<ChevronUp className="ml-2 h-4 w-4" />
				) : (
					<ChevronDown className="ml-2 h-4 w-4" />
				)}
			</Button>
		</CollapsibleTrigger>
		<CollapsibleContent className="space-y-2">
			<div className="p-4 bg-accent/20 rounded-lg text-sm text-muted-foreground">
				<h4 className="font-semibold text-foreground mb-2">
					Key License Terms:
				</h4>
				<ul className="space-y-1">
					{LICENSE_TERMS.map((term) => (
						<li key={term}>• {term}</li>
					))}
				</ul>
				<div className="mt-3 pt-3 border-t border-border">
					<p className="text-xs mb-2">
						<button
							onClick={() => openLegal("terms")}
							className="text-primary hover:underline"
						>
							View full Terms & Conditions
						</button>{" "}
						for complete license details and restrictions.
					</p>
				</div>
			</div>
		</CollapsibleContent>
	</Collapsible>
);

export default LicenseDetails;
