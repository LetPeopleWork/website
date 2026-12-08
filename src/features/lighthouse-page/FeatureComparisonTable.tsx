import { Check, Info, XCircle } from "lucide-react";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { COMPARISON_GROUPS, type ComparisonCell } from "./comparison";

// The comparison table of the three editions, for both designs of the page.

const renderFeature = (cell: ComparisonCell) => {
	if (typeof cell === "object" && cell !== null && "tooltip" in cell) {
		return (
			<div className="flex items-center space-x-2">
				<span>{cell.label}</span>
				<TooltipProvider>
					<Tooltip>
						<TooltipTrigger>
							<Info className="h-4 w-4 text-blue-500" />
						</TooltipTrigger>
						<TooltipContent>
							<p className="text-sm max-w-xs">{cell.tooltip}</p>
						</TooltipContent>
					</Tooltip>
				</TooltipProvider>
			</div>
		);
	}
	return cell as string;
};

const renderValue = (cell: ComparisonCell, accent = false) => {
	if (typeof cell === "boolean") {
		return cell
			? <Check className="h-5 w-5 text-green-600 mx-auto" />
			: <XCircle className="h-5 w-5 text-red-500 mx-auto" />;
	}
	return <span className={accent ? "text-primary font-semibold" : "text-muted-foreground"}>{cell as string}</span>;
};

const FeatureComparisonTable = () => (
	<div className="overflow-x-auto">
		<table className="w-full">
			<thead>
				<tr className="border-b border-border">
					<th className="text-left py-4 px-4 font-semibold text-foreground">
						Feature
					</th>
					<th className="text-center py-4 px-4 font-semibold text-foreground">
						Community
					</th>
					<th className="text-center py-4 px-4 font-semibold text-primary">
						Self-Service
					</th>
					<th className="text-center py-4 px-4 font-semibold text-primary">
						Enterprise
					</th>
				</tr>
			</thead>
			<tbody className="divide-y divide-border">
				{COMPARISON_GROUPS.flatMap((group, gi) => [
					<tr key={`g${gi}`}>
						<td colSpan={4} className="py-4 px-4 font-semibold text-foreground bg-accent/30">
							{group.title}
						</td>
					</tr>,
					...group.rows.map((row, ri) => (
						<tr key={`g${gi}r${ri}`}>
							<td className="py-3 px-4 text-muted-foreground">
								{renderFeature(row.feature)}
							</td>
							<td className="py-3 px-4 text-center">{renderValue(row.community)}</td>
							<td className="py-3 px-4 text-center">{renderValue(row.self, true)}</td>
							<td className="py-3 px-4 text-center">{renderValue(row.enterprise, true)}</td>
						</tr>
					)),
				])}
			</tbody>
		</table>
	</div>
);

export default FeatureComparisonTable;
