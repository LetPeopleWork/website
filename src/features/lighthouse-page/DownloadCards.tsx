import {
	ArrowUpRight,
	Check,
	Copy,
	Download,
	Laptop,
	Server as ServerIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import {
	LIGHTHOUSE_HELM_DOCS_URL,
	LIGHTHOUSE_SERVER_DOCS_URL,
} from "@/lib/lighthouseDownloads";
import OsIcon from "./OsIcon";
import { serverDownloads, standaloneDownloads } from "./pageData";
import type { LighthousePage } from "./useLighthousePage";

type DownloadCardsProps = Pick<
	LighthousePage,
	"copiedCommand" | "downloadRelease" | "copyServerCommand"
>;

// The two download cards: the desktop app and the server edition. The same
// lists and the same clicks in both designs of the Lighthouse page.
const DownloadCards = ({
	copiedCommand,
	downloadRelease,
	copyServerCommand,
}: DownloadCardsProps) => (
	<div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
		{/* Standalone card */}
		<Card>
			<CardContent className="p-6">
				<div className="flex items-center gap-3 mb-3">
					<div className="w-10 h-10 bg-accent rounded-lg flex items-center justify-center text-primary">
						<Laptop className="h-5 w-5" />
					</div>
					<div>
						<h3 className="text-lg font-semibold text-foreground">
							Standalone
						</h3>
						<p className="text-xs text-muted-foreground">
							Desktop app with auto-updates
						</p>
					</div>
				</div>
				<p className="text-sm text-muted-foreground mb-5">
					Best for personal use and getting started quickly. Runs as a
					native desktop application.
				</p>
				<div className="space-y-0.5">
					{standaloneDownloads.map((item) => (
						<TooltipProvider key={`${item.os}-${item.label}`}>
							<Tooltip>
								<TooltipTrigger asChild>
									<button
										className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-accent/60 transition-colors text-left group"
										onClick={() => downloadRelease("standalone", item)}
									>
										<span className="shrink-0 w-5 h-5 flex items-center justify-center text-muted-foreground">
											<OsIcon os={item.os} className="h-4 w-4" />
										</span>
										<span className="flex-1 text-sm">{item.label}</span>
										<Download className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
									</button>
								</TooltipTrigger>
								<TooltipContent side="right">
									<p className="max-w-xs text-xs">{item.tooltip}</p>
								</TooltipContent>
							</Tooltip>
						</TooltipProvider>
					))}
				</div>
			</CardContent>
		</Card>

		{/* Server card */}
		<Card>
			<CardContent className="p-6">
				<div className="flex items-center gap-3 mb-3">
					<div className="w-10 h-10 bg-accent rounded-lg flex items-center justify-center text-primary">
						<ServerIcon className="h-5 w-5" />
					</div>
					<div>
						<h3 className="text-lg font-semibold text-foreground">
							Server
						</h3>
						<p className="text-xs text-muted-foreground">
							Host Lighthouse yourself
						</p>
					</div>
				</div>
				<p className="text-sm text-muted-foreground mb-5">
					Best for hosting Lighthouse centrally for multiple users.
					Available for Windows, Linux, as a Docker container, and on
					Kubernetes with our Helm chart.
				</p>
				<div className="space-y-0.5">
					{serverDownloads.map((item) => {
						const command = item.command;
						return (
							<TooltipProvider key={`${item.os}-${item.label}`}>
								<Tooltip>
									<TooltipTrigger asChild>
										<button
											className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-accent/60 transition-colors text-left group"
											onClick={() =>
												command
													? copyServerCommand(item)
													: downloadRelease("server", item)
											}
										>
											<span className="shrink-0 w-5 h-5 flex items-center justify-center text-muted-foreground">
												<OsIcon os={item.os} className="h-4 w-4" />
											</span>
											<span className="flex-1 text-sm">
												{item.label}
											</span>
											{command ? (
												copiedCommand === command ? (
													<Check className="h-3.5 w-3.5 text-green-500" />
												) : (
													<Copy className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
												)
											) : (
												<Download className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
											)}
										</button>
									</TooltipTrigger>
									<TooltipContent side="right">
										<p className="max-w-xs text-xs">{item.tooltip}</p>
									</TooltipContent>
								</Tooltip>
							</TooltipProvider>
						);
					})}
				</div>
				<p className="mt-4 px-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-primary">
					<a
						href={LIGHTHOUSE_SERVER_DOCS_URL}
						target="_blank"
						rel="noopener noreferrer"
						className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
					>
						Server installation guide
						<ArrowUpRight className="h-3 w-3" />
					</a>
					<a
						href={LIGHTHOUSE_HELM_DOCS_URL}
						target="_blank"
						rel="noopener noreferrer"
						className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
					>
						Kubernetes guide
						<ArrowUpRight className="h-3 w-3" />
					</a>
				</p>
			</CardContent>
		</Card>
	</div>
);

export default DownloadCards;
