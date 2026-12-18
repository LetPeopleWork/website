import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CeConformityNote from "./CeConformityNote";

describe("CeConformityNote", () => {
	it("shows the CE marking and links to the EU Declaration of Conformity", () => {
		render(<CeConformityNote />);
		expect(screen.getByRole("img", { name: "CE marking" })).toBeInTheDocument();
		const link = screen.getByRole("link", { name: "EU Declaration of Conformity" });
		expect(link).toHaveAttribute(
			"href",
			"https://docs.lighthouse.letpeople.work/compliance/declaration-of-conformity.html",
		);
	});
});
