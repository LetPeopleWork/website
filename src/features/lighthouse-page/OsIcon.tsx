import { Anchor, Command, Container, Monitor, Terminal } from "lucide-react";

const WindowsIcon = ({ className }: { className?: string }) => (
	<svg
		viewBox="0 0 24 24"
		className={className}
		fill="currentColor"
		aria-hidden="true"
	>
		<path d="M0 0h11.4v11.4H0ZM12.6 0H24v11.4H12.6ZM0 12.6h11.4V24H0ZM12.6 12.6H24V24H12.6Z" />
	</svg>
);

/** The icon of a download target: an operating system, Docker or Helm. */
const OsIcon = ({ os, className }: { os: string; className?: string }) => {
	switch (os) {
		case "windows":
			return <WindowsIcon className={className} />;
		case "macos":
			return <Command className={className} />;
		case "linux":
			return <Terminal className={className} />;
		case "docker":
			return <Container className={className} />;
		case "helm":
			return <Anchor className={className} />;
		default:
			return <Monitor className={className} />;
	}
};

export default OsIcon;
