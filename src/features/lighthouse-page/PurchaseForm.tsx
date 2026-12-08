import {
	ArrowRight,
	Building,
	Calendar as CalendarIcon,
	Mail,
	User,
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import type { LighthousePage } from "./useLighthousePage";

type PurchaseFormProps = Pick<
	LighthousePage,
	"purchaseForm" | "setPurchaseForm" | "isProcessingPayment" | "handlePurchase"
>;

// The form that starts a Self-Service purchase. One form for both designs of
// the Lighthouse page: this is the path the money takes, so there is only one
// of it. The colours come from the theme around it.
const PurchaseForm = ({
	purchaseForm,
	setPurchaseForm,
	isProcessingPayment,
	handlePurchase,
}: PurchaseFormProps) => (
	<div className="bg-gradient-subtle rounded-xl p-8">
		<h4 className="text-xl font-bold text-foreground mb-6">
			License Information
		</h4>

		<div className="space-y-4 mb-8">
			<div className="space-y-2">
				<Label
					htmlFor="name"
					className="flex items-center space-x-2"
				>
					<User className="h-4 w-4" />
					<span>Full Name</span>
				</Label>
				<Input
					id="name"
					placeholder="Enter your full name"
					value={purchaseForm.name}
					onChange={(e) =>
						setPurchaseForm({
							...purchaseForm,
							name: e.target.value,
						})
					}
				/>
			</div>

			<div className="space-y-2">
				<Label
					htmlFor="email"
					className="flex items-center space-x-2"
				>
					<Mail className="h-4 w-4" />
					<span>Email Address</span>
				</Label>
				<Input
					id="email"
					type="email"
					placeholder="Enter your email address"
					value={purchaseForm.email}
					onChange={(e) =>
						setPurchaseForm({
							...purchaseForm,
							email: e.target.value,
						})
					}
				/>
			</div>

			<div className="space-y-2">
				<Label
					htmlFor="organization"
					className="flex items-center space-x-2"
				>
					<Building className="h-4 w-4" />
					<span>Organization</span>
				</Label>
				<Input
					id="organization"
					placeholder="Enter your organization name"
					value={purchaseForm.organization}
					onChange={(e) =>
						setPurchaseForm({
							...purchaseForm,
							organization: e.target.value,
						})
					}
				/>
			</div>

			<div className="space-y-2">
				<Label
					htmlFor="validFrom"
					className="flex items-center space-x-2"
				>
					<CalendarIcon className="h-4 w-4" />
					<span>License Valid From</span>
				</Label>
				<Popover>
					<PopoverTrigger asChild>
						<Button
							id="validFrom"
							variant="outline"
							className="w-full justify-start text-left font-normal"
						>
							<CalendarIcon className="mr-2 h-4 w-4" />
							{purchaseForm.validFrom ? (
								format(purchaseForm.validFrom, "PPP")
							) : (
								<span>Pick a date</span>
							)}
						</Button>
					</PopoverTrigger>
					<PopoverContent className="w-auto p-0">
						<Calendar
							mode="single"
							selected={purchaseForm.validFrom}
							onSelect={(date) =>
								date &&
								setPurchaseForm({
									...purchaseForm,
									validFrom: date,
								})
							}
							disabled={(date) =>
								date < new Date(new Date().setHours(0, 0, 0, 0))
							}
							initialFocus
						/>
					</PopoverContent>
				</Popover>
				<p className="text-xs text-muted-foreground">
					Choose when you want your license to start being valid.
					Defaults to today.
				</p>
			</div>
		</div>

		<Button
			size="lg"
			className="w-full bg-gradient-primary hover:opacity-90 transition-opacity text-white"
			disabled={
				!purchaseForm.name ||
				!purchaseForm.email ||
				!purchaseForm.organization ||
				isProcessingPayment
			}
			onClick={() => handlePurchase()}
		>
			{isProcessingPayment
				? "Processing..."
				: "Purchase License Now"}
			<ArrowRight className="ml-2 h-4 w-4" />
		</Button>

		<p className="text-xs text-muted-foreground text-center mt-4">
			You will be forwarded to Stripe to securely complete your
			payment
		</p>
	</div>
);

export default PurchaseForm;
