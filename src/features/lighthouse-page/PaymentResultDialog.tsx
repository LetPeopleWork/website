import { CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import type { PaymentResult } from "./useLighthousePage";

interface PaymentResultDialogProps {
	result: PaymentResult;
	onClose: () => void;
}

// What a buyer sees on the return from Stripe: paid, or canceled. The same
// dialog in both designs of the Lighthouse page.
const PaymentResultDialog = ({ result, onClose }: PaymentResultDialogProps) => (
	<Dialog
		open={result.show}
		onOpenChange={(open) => !open && onClose()}
	>
		<DialogContent className="sm:max-w-md">
			<DialogHeader className="text-center">
				<div className="flex justify-center mb-4">
					{result.type === "success" ? (
						<div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
							<CheckCircle className="h-8 w-8 text-green-600" />
						</div>
					) : (
						<div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
							<XCircle className="h-8 w-8 text-red-600" />
						</div>
					)}
				</div>
				<DialogTitle
					className={`text-xl font-bold ${result.type === "success" ? "text-green-700" : "text-red-700"}`}
				>
					{result.title}
				</DialogTitle>
			</DialogHeader>
			<div className="text-center space-y-4">
				{result.type === "success" ? (
					<div className="text-muted-foreground leading-relaxed space-y-3 text-left">
						<p>
							Your payment has been processed successfully. We're preparing
							your premium license and will send it to your email shortly
							from licensing@lighthouse.letpeople.work.
						</p>
						<p>
							Expect it within the next 4 hours. Please check your inbox and
							spam folder.
						</p>
						<p>
							Haven't received it? No worries – just drop us a line at{" "}
							<a
								href="mailto:licensing@letpeople.work"
								className="text-primary hover:underline"
							>
								licensing@letpeople.work
							</a>{" "}
							and we'll sort it out.
						</p>
					</div>
				) : (
					<p className="text-muted-foreground leading-relaxed">
						{result.description}
					</p>
				)}
				<Button
					onClick={onClose}
					className={`w-full ${
						result.type === "success"
							? "bg-green-600 hover:bg-green-700 text-white"
							: "bg-red-600 hover:bg-red-700 text-white"
					}`}
				>
					{result.type === "success" ? "Got it!" : "Understood"}
				</Button>
			</div>
		</DialogContent>
	</Dialog>
);

export default PaymentResultDialog;
