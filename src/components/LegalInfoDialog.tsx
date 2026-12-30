import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { EFFECTIVE_DATE } from "@/lib/legal";

interface LegalInfoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: "impressum" | "privacy" | "terms";
}

const LegalInfoDialog: React.FC<LegalInfoDialogProps> = ({
  open,
  onOpenChange,
  defaultTab = "impressum",
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Legal Information</DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue={defaultTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="impressum">Impressum</TabsTrigger>
            <TabsTrigger value="privacy">Privacy Policy</TabsTrigger>
            <TabsTrigger value="terms">Terms & Conditions</TabsTrigger>
          </TabsList>
          
          <TabsContent value="impressum" className="mt-6">
            <div className="prose prose-sm max-w-none">
              <h1 className="text-2xl font-bold mb-4">Impressum</h1>
              
              <div className="mb-6">
                <h2 className="text-xl font-semibold mb-2">LetPeopleWork GmbH</h2>
                <p className="text-muted-foreground">
                  Mühlackerstrasse 108<br />
                  8046 Zürich<br />
                  Schweiz
                </p>
              </div>
              
              <div className="mb-6">
                <h2 className="text-xl font-semibold mb-2">Contact</h2>
                <p className="text-muted-foreground">
                  E-Mail: <a href="mailto:contact@letpeople.work" className="text-primary hover:underline">contact@letpeople.work</a><br />
                  Internet: <a href="https://letpeople.work" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">https://letpeople.work</a>
                </p>
              </div>
              
              <div>
                <p className="text-muted-foreground mb-2">
                  <strong>Handelsregistereintrag:</strong> CHE-475.430.912
                </p>
                <p className="text-muted-foreground">
                  <strong>Vertretungsberechtigte Personen:</strong><br />
                  Benjamin Max Huser, Geschäftsführer<br />
                  Peter Waldemar Zylka-Greger, Geschäftsführer
                </p>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="privacy" className="mt-6">
            <div className="prose prose-sm max-w-none">
              <h1 className="text-2xl font-bold mb-4">Privacy Policy</h1>
              
              <div className="space-y-6 text-muted-foreground">
                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">1. Data Controller</h2>
                  <p>
                    LetPeopleWork GmbH, Mühlackerstrasse 108, 8046 Zürich, Switzerland, is responsible for processing personal data collected via the website{" "}
                    <a href="https://letpeople.work" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      https://letpeople.work
                    </a>{" "}
                    and via email at{" "}
                    <a href="mailto:contact@letpeople.work" className="text-primary hover:underline">
                      contact@letpeople.work
                    </a>, and via usage data sent by self-hosted Lighthouse instances where somebody using that instance has consented to it (section 6).
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">2. Types of Data Processed</h2>
                  <p className="mb-2">We process personal data that you voluntarily supply to us:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Contact details (e.g., name, email) when you send inquiries.</li>
                    <li>Payment-related data (e.g., credit card details) only through Stripe.</li>
                    <li>Workshop sign-ups: your name and email, and if you give them, your company and a short note about your work.</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">3. Legal Basis & Purpose</h2>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li><strong>Contract fulfillment:</strong> We process data to respond to your inquiries, to provide purchased services, and to conduct billing via Stripe.</li>
                    <li><strong>Legitimate interest:</strong> For business communication and service improvement.</li>
                    <li>Stripe processes payment data on our behalf, acting as a data processor. All payment information is handled according to Stripe's privacy policy and agreements.</li>
                    <li><strong>Workshop sign-ups:</strong> we use your sign-up to reserve your seat, to take the payment (card or TWINT through Stripe, or by invoice, for which we also store the billing address you give us; the invoice is sent through Stripe too), to prepare the preparatory call and to run the workshop (contract fulfillment). The sign-up is stored in our database at Supabase, and the emails are sent through Mailgun; both act as data processors on our behalf. Nothing is sent to your email address before the payment has gone through or, for an invoice, before we have checked your sign-up and sent you the invoice. To stop one sender from blocking the sign-up with many attempts, a sign-up also keeps a one-way code made from your network address for at most one day; the address itself is not stored (legitimate interest).</li>
                    <li><strong>Assessment, trial request, survey and license purchase:</strong> to stop scripts from misusing these forms (to send mail, or to open many check-out pages), each form counts how often it is used per day. For the assessment, the trial request and the license purchase, this count also keeps a one-way code made from your email address and one made from your network address, for at most one day; it does not keep the addresses themselves. The survey keeps no such code (legitimate interest).</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">4. Data Transfer & International Transfers</h2>
                  <p>
                    Stripe is responsible for cross-border data transfers. They self-certify under the EU/Swiss Data Privacy Framework or use Standard Contractual Clauses as necessary.{" "}
                    <a href="https://stripe.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      stripe.com
                    </a>
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">5. Cookies & Analytics</h2>
                  <p className="mb-2">We set no cookies of our own, and we use no advertising or cross-site tracking.</p>
                  <p className="mb-2">
                    To understand how our website is used, we use Plausible Analytics, a privacy-friendly, cookieless web analytics service hosted in the European Union. Plausible sets no cookies, stores no personal data, and does not track visitors across websites or devices. It collects only aggregated, anonymous statistics such as page views, referring sources, and country (derived from the IP address, which is never stored). The legal basis is our legitimate interest (Art. 6(1)(f) GDPR) in understanding and improving our website. A data processing agreement is in place with the provider.{" "}
                    <a href="https://plausible.io/data-policy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      plausible.io/data-policy
                    </a>
                  </p>
                  <p>
                    Although Stripe may deploy cookies when customers complete checkout, we neither control nor place them from our site.{" "}
                    <a href="https://stripe.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      stripe.com
                    </a>
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">6. Usage Data from Lighthouse Instances</h2>
                  <p className="mb-2">
                    Lighthouse is self-hosted: it runs on your own infrastructure, and we have no access to it. Separately from the website, a Lighthouse instance can send us a limited record of which parts of the product are used. This is off unless somebody using that instance switches it on — in the browser, or when the <code>lh</code> command line or the MCP server their assistant uses asks — and it can be switched off again at any time. A shared MCP server sends it only when the person who runs that server has switched it on for its users.
                  </p>
                  <p className="mb-2">Where it is switched on, we receive:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4 mb-2">
                    <li>A random identifier generated by your own Lighthouse for the browser, the copy of <code>lh</code> or the MCP server that agreed. It is derived from nothing about you, your organisation or your licence, and is the only identifier we receive.</li>
                    <li>The name of the action taken, chosen from a fixed list published in the Lighthouse documentation (for example, that a forecast was run by hand).</li>
                    <li>Which kind of client the action came from: the browser, the <code>lh</code> command line or an MCP server. Each client declares this itself, and it is not verified.</li>
                    <li>For actions on a Team or Portfolio page, which tab was opened — as an address this product publishes about itself, never one containing your identifiers.</li>
                    <li>Facts about the instance: the Lighthouse version, how it is deployed, which licence tier it runs, and whether authentication is switched on.</li>
                  </ul>
                  <p className="mb-2">
                    <strong>We do not receive any of your content.</strong> No work item titles, queries or descriptions; no team, portfolio or delivery names; no user names, email addresses or account identifiers; no free text of any kind; and no address your browser was at. The message carries no field capable of holding any of these.
                  </p>
                  <p className="mb-2">
                    <strong>Legal basis:</strong> your consent, Art. 6(1)(a) GDPR and the corresponding provisions of the Swiss FADP. Consent is given per browser, per copy of <code>lh</code> on each machine and per MCP server. It can be withdrawn at any time: through the usage data indicator in the Lighthouse footer, with <code>lh config usage-data off</code>, or by the person running the MCP server. Withdrawal has no effect on the lawfulness of what was sent beforehand. Withdrawal stops future sending; it does not erase what was already received, which is deleted on the retention period below.
                  </p>
                  <p className="mb-2">
                    <strong>Processor and location:</strong> PostHog, on its Cloud EU service, with data at rest in the EU, under a data processing agreement. That agreement permits processing outside the European Economic Area, including in the United States, under Standard Contractual Clauses. PostHog's data processing agreement is the authority on this, rather than our summary of it: <a href="https://posthog.com/dpa" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">posthog.com/dpa</a>.
                  </p>
                  <p className="mb-2">
                    <strong>Retention:</strong> one year, after which it is deleted by the processor.
                  </p>
                  <p>
                    <strong>What it cannot tell us:</strong> this data counts browsers, command lines and MCP servers, not installations or people. Nothing in it identifies which instance sent it, so two colleagues on the same Lighthouse are indistinguishable from two people at different companies, and one person who agreed both in the browser and in <code>lh</code> counts twice. A full account of what is sent, what is never sent, and what is stored on your own server is published in the Lighthouse documentation.
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">7. Storage Period</h2>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li><strong>Inquiry data:</strong> Deleted after 2 years unless ongoing business relationship exists.</li>
                    <li><strong>Workshop sign-ups:</strong> Deleted 12 months after the workshop's last session. Sign-ups that were never paid are deleted after four days.</li>
                    <li><strong>Contract/billing data:</strong> Retained for 10 years as required by Swiss commercial law.</li>
                    <li><strong>Payment data:</strong> Processed and stored by Stripe according to their retention policies.</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">8. Your Rights</h2>
                  <p className="mb-2">Under Swiss data protection law, you have the right to:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li><strong>Information:</strong> Request information about data processing</li>
                    <li><strong>Access:</strong> Request access to your data</li>
                    <li><strong>Rectification:</strong> Request correction of incorrect data</li>
                    <li><strong>Deletion:</strong> Request deletion of your data (subject to legal retention requirements)</li>
                    <li><strong>Data portability:</strong> Request your data in a structured format</li>
                    <li><strong>Objection:</strong> Object to processing based on legitimate interests</li>
                  </ul>
                  <p className="mt-2">
                    To exercise these rights, contact us at{" "}
                    <a href="mailto:contact@letpeople.work" className="text-primary hover:underline">
                      contact@letpeople.work
                    </a>. We will respond within 30 days.
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">9. Data Security</h2>
                  <p>We implement appropriate technical and organizational measures to protect your personal data against unauthorized access, loss, or misuse. All data transmission is encrypted using HTTPS.</p>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">10. Changes to This Policy</h2>
                  <p>We may update this document if services change. The version in force is the one published on our website, with the effective date noted.</p>
                  <p className="mt-2 font-semibold">Effective Date: {EFFECTIVE_DATE}</p>
                </div>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="terms" className="mt-6">
            <div className="prose prose-sm max-w-none">
              <h1 className="text-2xl font-bold mb-4">Terms and Conditions</h1>
              
              <div className="space-y-6 text-muted-foreground">
                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">1. Scope</h2>
                  <p>
                    These Terms and Conditions (T&Cs) govern the contractual relationship between LetPeopleWork GmbH, Mühlackerstrasse 108, 8046 Zürich, Switzerland ("we", "us"), and our customers ("you") for services and products offered via{" "}
                    <a href="https://letpeople.work" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      https://letpeople.work
                    </a>, including training, workshops, consulting, and software licenses.
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">2. Services Offered</h2>
                  <p>
                    We offer professional training, workshops, consulting services, and licenses for our proprietary software. Details of each service or product are described on the website or agreed individually in writing.
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">3. Contract Conclusion</h2>
                  <p>
                    A contract is formed when you submit an order via the website or in writing and we confirm it. For software licenses or custom consulting, a separate written agreement may apply.
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">4. Prices and Payment</h2>
                  <p>
                    Prices are in Swiss Francs (CHF), unless otherwise stated. Payment is due in advance unless otherwise agreed. Payment is processed via Stripe or invoice.
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">5. Cancellation and Refund Policy</h2>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li><strong>Workshops and Training:</strong> Free cancellation up to 7 days before the start. No refunds thereafter.</li>
                    <li><strong>Consulting:</strong> Cancellations must be communicated at least 48 hours in advance. Otherwise, we may charge the agreed rate.</li>
                    <li><strong>Software Licenses:</strong> No refund after delivery or activation unless otherwise agreed.</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">6. Intellectual Property</h2>
                  <p>
                    All materials, documentation, and software are protected by copyright and remain the intellectual property of LetPeopleWork GmbH. No reproduction, distribution, or modification is permitted without our written consent.
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">7. Software License Terms</h2>
                  
                  <div className="ml-4 space-y-4">
                    <div>
                      <h3 className="text-base font-medium mb-1 text-foreground">7.1 Scope of License</h3>
                      <p>
                        When purchasing a license for our software, you receive a non-exclusive, non-transferable right to use the software within your organization for up to 50 active instances. This includes use across teams or departments within the same legal entity.
                      </p>
                    </div>

                    <div>
                      <h3 className="text-base font-medium mb-1 text-foreground">7.2 Use by Consulting Firms</h3>
                      <p>
                        Consulting firms may purchase licenses for internal use, including when providing services or performing analyses for external clients. However, if the client organization intends to use the software regularly, it must acquire its own license.
                      </p>
                    </div>

                    <div>
                      <h3 className="text-base font-medium mb-1 text-foreground">7.3 Duration and Updates</h3>
                      <p>
                        Each license is valid for 12 months from the purchase date and includes access to all software updates released within the licensed period.
                      </p>
                    </div>

                    <div>
                      <h3 className="text-base font-medium mb-1 text-foreground">7.4 Features and Scope</h3>
                      <p>
                        The scope of premium features may change over time. We reserve the right to add, modify, or remove features during the license term.
                      </p>
                    </div>

                    <div>
                      <h3 className="text-base font-medium mb-1 text-foreground">7.5 No Service Level Agreements (SLAs)</h3>
                      <p>
                        No specific support or uptime guarantees (SLAs) are included with the license. Support may be offered at our discretion or under a separate agreement.
                      </p>
                    </div>

                    <div>
                      <h3 className="text-base font-medium mb-1 text-foreground">7.6 Restrictions and Compliance</h3>
                      <p>
                        Licenses may not be shared, sublicensed, resold, or transferred to third parties. We reserve the right to audit usage and terminate licenses in case of misuse or violations of these terms.
                      </p>
                    </div>

                    <div>
                      <h3 className="text-base font-medium mb-1 text-foreground">7.7 Disclaimer of Warranty</h3>
                      <p>
                        The software is provided "as is" without any warranty of fitness for a particular purpose or uninterrupted availability. To the extent permitted by law, we disclaim all warranties.
                      </p>
                    </div>

                    <div>
                      <h3 className="text-base font-medium mb-1 text-foreground">7.8 Breach and Consequences</h3>
                      <p className="mb-2">
                        In case of a breach of the license terms, including but not limited to exceeding the permitted usage scope, sharing the license across organizations, or sublicensing, we reserve the right to:
                      </p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Terminate the license with immediate effect</li>
                        <li>Disable access to the software and associated services</li>
                        <li>Seek compensation for unlicensed usage or damages</li>
                        <li>Refuse refunds and exclude the customer from future licensing</li>
                      </ul>
                      <p className="mt-2">
                        Deliberate violations may lead to legal action under applicable Swiss civil or criminal law.
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">8. Warranty and Liability</h2>
                  <p className="mb-2">
                    We provide our services with professional care. However, we do not guarantee specific outcomes.
                  </p>
                  <p>
                    To the extent permitted by law, we disclaim liability for indirect or consequential damages. Liability for direct damages is limited to the amount paid for the service or license.
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">9. Data Protection</h2>
                  <p>
                    We process your personal data in accordance with our Privacy Policy and applicable Swiss data protection law.
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">10. Applicable Law and Jurisdiction</h2>
                  <p>
                    These terms are governed by Swiss law. The exclusive place of jurisdiction is Zürich, Switzerland.
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">11. Contact</h2>
                  <p>
                    LetPeopleWork GmbH<br />
                    Mühlackerstrasse 108<br />
                    8046 Zürich<br />
                    Switzerland<br />
                    <a href="mailto:contact@letpeople.work" className="text-primary hover:underline">
                      contact@letpeople.work
                    </a>
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground">12. Football Allegiances (Non-Binding)</h2>
                  <p className="mb-2">
                    By engaging in business with LetPeopleWork GmbH, you tacitly acknowledge the cultural, emotional, and entirely subjective greatness of the following teams:
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Grasshopper Club Zürich</li>
                    <li>VfL Bochum</li>
                    <li>FC Barcelona</li>
                    <li>Dagenham & Redbridge FC</li>
                    <li>Wycombe Wanderers F.C.</li>
                    <li>Philadelphia Eagles</li>
                    <li>Cleveland Browns</li>
                    <li>Newcastle United F.C.</li>
                  </ul>
                  <p className="mt-2">
                    This clause is strictly non-binding, has no legal consequences, and does not affect your rights, licenses, or obligations in any way. However, failure to show appropriate enthusiasm for these teams may result in harmless banter or unsolicited memes in future correspondence.
                  </p>
                  <p className="mt-4 font-semibold">Effective Date: {EFFECTIVE_DATE}</p>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default LegalInfoDialog;
