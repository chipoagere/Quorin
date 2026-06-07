import type { Metadata } from "next";
import { LegalShell, H2 } from "../_LegalShell";

export const metadata: Metadata = { title: "Terms of Service — Quorin" };

export default function TermsPage() {
  return (
    <LegalShell title="Terms of Service" updated="June 7, 2026">
      <p>
        These Terms govern your access to and use of Quorin (the &ldquo;Service&rdquo;),
        operated by [Company legal name], [Estonia registration number], registered in Estonia
        (&ldquo;Quorin&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). By creating an account you
        agree to these Terms.
      </p>

      <H2>1. Accounts</H2>
      <p>
        You must provide accurate information and keep your credentials secure. You are
        responsible for all activity under your organization&rsquo;s account. Administrators may
        invite and remove members and control their access.
      </p>

      <H2>2. The Service</H2>
      <p>
        Quorin connects to third-party software you authorize, evaluates recorded actions against
        protocols you configure, and produces reports and an audit trail. You are responsible for
        the protocols you define and for confirming they reflect your obligations.
      </p>

      <H2>3. Compliance disclaimer</H2>
      <p>
        Quorin is a monitoring and reporting tool. It is not legal, regulatory, or audit advice,
        and it does not replace your quality management system, a qualified person, or a
        regulator&rsquo;s judgment. Reports and integrity features are provided to support your
        processes, not to certify compliance on your behalf. You remain solely responsible for
        meeting your regulatory obligations.
      </p>

      <H2>4. Subscriptions and billing</H2>
      <p>
        Paid plans are billed in advance through our payment processor on a recurring basis until
        cancelled. Fees are non-refundable except where required by law. We may change pricing
        with reasonable notice. Failure to pay may result in suspension or downgrade.
      </p>

      <H2>5. Acceptable use</H2>
      <p>
        You may not misuse the Service, attempt to access data that is not yours, reverse engineer
        it, or use it to violate any law. You must hold valid authorization for any third-party
        system you connect.
      </p>

      <H2>6. Data</H2>
      <p>
        Our handling of personal data is described in the Privacy Policy. Where we process
        personal data on your behalf, a Data Processing Agreement applies and forms part of these
        Terms.
      </p>

      <H2>7. Availability and warranties</H2>
      <p>
        The Service is provided &ldquo;as is&rdquo; without warranties of any kind to the maximum
        extent permitted by law. We do not warrant that the Service will be uninterrupted or
        error-free.
      </p>

      <H2>8. Limitation of liability</H2>
      <p>
        To the maximum extent permitted by law, Quorin&rsquo;s total liability arising out of or
        related to the Service is limited to the fees you paid in the twelve months before the
        event giving rise to the claim. We are not liable for indirect, incidental, or
        consequential damages.
      </p>

      <H2>9. Termination</H2>
      <p>
        You may cancel at any time. We may suspend or terminate access for breach of these Terms.
        On termination you may export your data for a reasonable period, after which it may be
        deleted.
      </p>

      <H2>10. Governing law</H2>
      <p>
        These Terms are governed by the laws of Estonia, and disputes are subject to the
        exclusive jurisdiction of the courts of Estonia, unless mandatory local law provides
        otherwise.
      </p>

      <H2>11. Contact</H2>
      <p>Questions about these Terms: [legal@quorin.app].</p>
    </LegalShell>
  );
}
