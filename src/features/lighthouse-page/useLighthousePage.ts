import { useEffect, useState } from "react";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { trackVideoPlay, VIDEOS } from "@/features/film/videos";
import {
	pathFromSearch,
	questionFromSearch,
	type QuestionTab,
} from "@/features/paths/paths";
import {
	findAssetByPattern,
	LIGHTHOUSE_GITHUB_RELEASES_URL,
	type ReleaseAsset,
} from "@/lib/lighthouseDownloads";
import { trackDownload, trackEvent } from "@/lib/plausible";
import type { DownloadEntry } from "./pageData";

// Everything the Lighthouse page does, apart from how it looks: the purchase,
// the return from Stripe, the downloads, the trial and legal dialogs, deep
// links. Both designs of the page (A in src/pages/Lighthouse.tsx, B in
// src/features/lighthouse-b) use this one hook, so they cannot behave
// differently or send different events.

export interface PaymentResult {
	show: boolean;
	type: "success" | "canceled";
	title: string;
	description: string;
}

// The dialog a Stripe checkout return (?payment=success|canceled) opens with.
export function paymentResultFromSearch(search: string): PaymentResult {
	const paymentStatus = new URLSearchParams(search).get("payment");
	if (paymentStatus === "success") {
		return {
			show: true,
			type: "success",
			title: "Upgrade Complete! 🎉",
			description:
				"Your payment has been processed successfully. We're preparing your premium license and will send it to your email shortly from licensing@lighthouse.letpeople.work.\n\nExpected it within the next 4 hours. Please check your inbox and spam folder.\n\nHaven't received it? No worries – just drop us a line at licensing@letpeople.work and we'll sort it out.",
		};
	}
	if (paymentStatus === "canceled") {
		return {
			show: true,
			type: "canceled",
			title: "Payment Canceled",
			description: "Your payment was canceled. You can try again anytime.",
		};
	}
	return { show: false, type: "success", title: "", description: "" };
}

// The section with the prices; it has this id in both designs.
export const PRICING_SECTION_ID = "lighthouse-premium";

export interface PurchaseFormValues {
	name: string;
	email: string;
	organization: string;
	validFrom: Date;
}

export const useLighthousePage = () => {
	const [latestVersion, setLatestVersion] = useState<string>("");
	const [releaseAssets, setReleaseAssets] = useState<ReleaseAsset[]>([]);
	const [copiedCommand, setCopiedCommand] = useState<string | null>(null);
	const [showLicenseDetails, setShowLicenseDetails] = useState(false);
	// Pre-filled from URL parameters (name, email, organization, validFrom).
	const [purchaseForm, setPurchaseForm] = useState<PurchaseFormValues>(() => {
		const urlParams = new URLSearchParams(window.location.search);
		const validFrom = urlParams.get("validFrom");
		return {
			name: urlParams.get("name") || "",
			email: urlParams.get("email") || "",
			organization: urlParams.get("organization") || "",
			validFrom: validFrom ? new Date(validFrom) : new Date(), // Default to today
		};
	});
	const [isProcessingPayment, setIsProcessingPayment] = useState(false);
	const [paymentResult, setPaymentResult] = useState<PaymentResult>(() =>
		paymentResultFromSearch(window.location.search),
	);
	const [showLegalDialog, setShowLegalDialog] = useState(false);
	const [filmOpen, setFilmOpen] = useState(false);
	const openFilm = () => {
		trackVideoPlay(VIDEOS.film, "lighthouse-hero");
		setFilmOpen(true);
	};
	const [legalTab, setLegalTab] = useState<"terms" | "privacy">("terms");
	// Which question tab opens first. ?question= (from Sizing Poker, for
	// example) names it directly; a homepage chip arrives as ?for= and opens
	// the tab that answers its situation. The page has no chip row of its own
	// any more: right above "Which question do you get asked?" it asked the
	// visitor to pick twice in a row.
	const [questionTab, setQuestionTab] = useState<QuestionTab>(
		() =>
			questionFromSearch(window.location.search) ??
			pathFromSearch(window.location.search)?.tab ??
			"when",
	);
	// Which trial CTA opened the dialog; null = closed. Analytics only.
	const [trialSource, setTrialSource] = useState<string | null>(null);
	const { toast } = useToast();

	// Fetch latest version from GitHub releases
	useEffect(() => {
		const fetchLatestVersion = async () => {
			try {
				const response = await fetch(
					"https://api.github.com/repos/LetPeopleWork/Lighthouse/releases/latest",
				);
				const data = await response.json();
				setLatestVersion(data.tag_name);
				setReleaseAssets(data.assets ?? []);
			} catch (error) {
				console.error("Failed to fetch latest version:", error);
				setLatestVersion("v25.7.27.1729");
			}
		};

		fetchLatestVersion();
	}, []);

	// Stripe payment result: the dialog state comes from the URL at first
	// render (paymentResultFromSearch); here we only track it and clear the
	// URL parameters once the dialog shows.
	useEffect(() => {
		const paymentStatus = new URLSearchParams(window.location.search).get("payment");
		if (paymentStatus !== "success" && paymentStatus !== "canceled") return;
		trackEvent(paymentStatus === "success" ? "License purchased" : "Checkout canceled", {
			source: "stripe-return",
		});
		setTimeout(() => {
			const newUrl = window.location.pathname;
			window.history.replaceState({}, document.title, newUrl);
		}, 1000); // Increased delay to ensure dialog shows
	}, []);

	// "Pricing seen": the section with the prices came into view, once per
	// visit to the page. The same event for both designs, so the A/B test can
	// say how many visitors get as far as the price (src/lib/homeVariant.ts).
	// Not a click, so it must not count as one for the bounce rate.
	useEffect(() => {
		const pricing = document.getElementById(PRICING_SECTION_ID);
		if (!pricing || typeof IntersectionObserver === "undefined") return;
		const observer = new IntersectionObserver(
			(entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return;
				observer.disconnect();
				trackEvent("Pricing seen", undefined, { interactive: false });
			},
			// A fifth of the screen must show it; a first line at the edge is not "seen".
			{ rootMargin: "0px 0px -20% 0px" },
		);
		observer.observe(pricing);
		return () => observer.disconnect();
	}, []);

	// Handle anchor navigation
	useEffect(() => {
		const hash = window.location.hash;
		if (hash) {
			// Small delay to ensure the page has rendered. An instant jump, not a
			// smooth scroll: someone arriving on a deep link (a guide's download
			// button, Sizing Poker's link to the Refinement tab) wants to be
			// there, and a smooth scroll never runs in a tab that isn't visible
			// yet, which left those visitors at the top of the page.
			setTimeout(() => {
				document.querySelector(hash)?.scrollIntoView();
			}, 100);
		}
	}, []);

	const copyToClipboard = async (text: string) => {
		try {
			// Check if clipboard API is available (requires HTTPS)
			if (navigator.clipboard && window.isSecureContext) {
				await navigator.clipboard.writeText(text);
				setCopiedCommand(text);
				setTimeout(() => setCopiedCommand(null), 2000);
			} else {
				// Fallback for HTTP sites
				const textArea = document.createElement("textarea");
				textArea.value = text;
				textArea.style.position = "fixed";
				textArea.style.left = "-999999px";
				textArea.style.top = "-999999px";
				document.body.appendChild(textArea);
				textArea.focus();
				textArea.select();

				try {
					document.execCommand("copy");
					setCopiedCommand(text);
					setTimeout(() => setCopiedCommand(null), 2000);
				} catch (err) {
					console.error("Fallback copy failed:", err);
					toast({
						title: "Copy failed",
						description: "Please copy the command manually",
						variant: "destructive",
					});
				} finally {
					document.body.removeChild(textArea);
				}
			}
		} catch (error) {
			console.error("Failed to copy to clipboard:", error);
			toast({
				title: "Copy failed",
				description: "Please copy the command manually",
				variant: "destructive",
			});
		}
	};

	const handlePurchase = async () => {
		if (
			!purchaseForm.name ||
			!purchaseForm.email ||
			!purchaseForm.organization
		) {
			toast({
				title: "Missing Information",
				description:
					"Please fill in your name, email address, and organization.",
				variant: "destructive",
			});
			return;
		}

		setIsProcessingPayment(true);

		try {
			const { data, error } = await supabase.functions.invoke(
				"create-payment",
				{
					body: {
						name: purchaseForm.name,
						email: purchaseForm.email,
						organization: purchaseForm.organization,
						validFrom: format(purchaseForm.validFrom, "yyyy-MM-dd"), // Format as YYYY-MM-DD
					},
				},
			);

			if (error) throw error;

			// Non-personal: no name, email or organisation is ever sent to analytics.
			trackEvent("Checkout started", { source: "license-purchase" });
			trackEvent("Form: Submission", { source: "license-purchase" });

			// Redirect to Stripe checkout in the same tab
			window.location.href = data.url;
		} catch (error) {
			console.error("Payment error:", error);
			toast({
				title: "Payment Error",
				description: "Failed to create payment session. Please try again.",
				variant: "destructive",
			});
			setIsProcessingPayment(false);
		}
	};

	/** Opens the trial dialog; the source says which button it was. */
	const openTrial = (source: string) => {
		setTrialSource(source);
		trackEvent("Trial dialog opened", { source });
	};

	/** Opens the legal dialog on the terms or on the privacy text. */
	const openLegal = (tab: "terms" | "privacy") => {
		setLegalTab(tab);
		setShowLegalDialog(true);
	};

	/** A row of the Downloads section: opens the file of the latest release. */
	const downloadRelease = (edition: "standalone" | "server", item: DownloadEntry) => {
		trackDownload({
			edition,
			platform: item.os,
			format: item.format,
			source: "downloads-section",
		});
		const url =
			findAssetByPattern(releaseAssets, item.assetPattern!)
				?.browser_download_url ?? LIGHTHOUSE_GITHUB_RELEASES_URL;
		window.open(url, "_blank");
	};

	/** A Docker or Helm row of the Downloads section: copies its command. */
	const copyServerCommand = (item: DownloadEntry) => {
		if (!item.command) return;
		trackEvent(
			item.os === "helm" ? "Helm command copied" : "Docker command copied",
			{ source: "downloads-section" },
		);
		copyToClipboard(item.command);
	};

	return {
		latestVersion,
		releaseAssets,
		copiedCommand,
		showLicenseDetails,
		setShowLicenseDetails,
		purchaseForm,
		setPurchaseForm,
		isProcessingPayment,
		paymentResult,
		setPaymentResult,
		showLegalDialog,
		setShowLegalDialog,
		filmOpen,
		setFilmOpen,
		openFilm,
		legalTab,
		questionTab,
		setQuestionTab,
		trialSource,
		setTrialSource,
		handlePurchase,
		openTrial,
		openLegal,
		downloadRelease,
		copyServerCommand,
	};
};

export type LighthousePage = ReturnType<typeof useLighthousePage>;
