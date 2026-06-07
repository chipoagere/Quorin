import type { Metadata } from "next";
import { LegalShell, H2 } from "../_LegalShell";

export const metadata: Metadata = { title: "Privacy Policy — Quorin" };

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy" updated="June 7, 2026">
      <p>
        This Policy explains how Quorin ([Company legal name], registered in Estonia) collects and
        processes personal data. For data we process on behalf of customers, the customer is the
        controller and Quorin is the processor under a Data Processing Agreement.
      </p>

      <H2>1. Data we collect</H2>
      <p>
        Account data (name, email, organization, hashed password); usage and audit data generated
        as you use the Service; data ingested from the third-party tools you connect (actions and
        their metadata); and billing details handled by our payment processor.
      </p>

      <H2>2. How we use it</H2>
      <p>
        To provide and secure the Service, evaluate actions against your protocols, generate
        reports, communicate with you, and meet legal obligations. We do not sell personal data.
      </p>

      <H2>3. Subprocessors</H2>
      <p>
        We rely on third parties to run the Service, including a cloud host and managed database,
        a payment processor (Stripe), an email provider (Resend), and an LLM provider for AI
        features. A current list with locations is available on request and maintained for the
        DPA.
      </p>

      <H2>4. AI processing</H2>
      <p>
        AI features send the minimum context needed (such as protocol text and summarized
        activity) to the configured LLM provider to draft protocols and answer questions. Confirm
        your provider&rsquo;s data-retention terms; configure a provider that meets your
        obligations.
      </p>

      <H2>5. Retention</H2>
      <p>
        We keep personal data for as long as your account is active and as needed to provide the
        Service or meet legal obligations, then delete or anonymize it. You can request export or
        deletion.
      </p>

      <H2>6. Your rights</H2>
      <p>
        Subject to applicable law (including the GDPR), you may access, correct, export, or delete
        your personal data, and object to or restrict certain processing. Contact us to exercise
        these rights.
      </p>

      <H2>7. Security</H2>
      <p>
        We use encryption in transit, hashed passwords, access controls, and a tamper-evident
        audit trail. No system is perfectly secure; we work to protect your data and will notify
        affected parties of breaches as required by law.
      </p>

      <H2>8. International transfers</H2>
      <p>
        Where data is transferred outside the EEA, we use appropriate safeguards such as Standard
        Contractual Clauses.
      </p>

      <H2>9. Contact</H2>
      <p>Privacy questions or requests: [privacy@quorin.app].</p>
    </LegalShell>
  );
}
