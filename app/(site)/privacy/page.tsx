import type { Metadata } from "next"
import Link from "next/link"
import { LegalEmail, LegalPage, LegalSection } from "@/components/site/legal"
import { routes } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How The Resonance Foundation collects, uses, and protects information about families, students, and volunteers.",
  alternates: { canonical: routes.privacy },
}

const LAST_UPDATED = "December 31, 2026"

export default function PrivacyPolicyPage() {
  return (
    <LegalPage title="Privacy Policy" updated={LAST_UPDATED}>
      <LegalSection title="Who we are">
        <p>
          The Resonance Foundation (&ldquo;we&rdquo;, &ldquo;us&rdquo;) is a Texas
          nonprofit organization that provides music education to students through
          volunteer tutors and local chapters. This policy describes how we handle
          information collected through our website and member portal at
          theresonancefoundation.org.
        </p>
      </LegalSection>

      <LegalSection title="Information we collect">
        <p>
          <strong>Account information.</strong> When a parent or guardian enrolls, or a
          tutor, officer, or volunteer joins, we collect their name, email address, and
          optionally a phone number, along with the chapter they belong to.
        </p>
        <p>
          <strong>Student information.</strong> Parents and guardians provide their
          student&rsquo;s name, instrument, and skill level so we can match students
          with tutors and track lesson progress. Student records are created and
          managed only by the parent or guardian and chapter staff. Students do not
          create accounts themselves.
        </p>
        <p>
          <strong>Program activity.</strong> We keep records of lessons, practice logs,
          assignments, event RSVPs and attendance, volunteer hours, and service
          certificates as part of running the program.
        </p>
        <p>
          <strong>Messages.</strong> The portal includes messaging between parents and
          program staff. Conversations involving a family are visible to that
          student&rsquo;s parent or guardian, and designated organization leadership
          can review message history for child-safety oversight.
        </p>
        <p>
          <strong>Donations.</strong> Donations are processed by PayPal. We receive and
          store the donation amount, date, and the donor name/email PayPal shares with
          us. We never see or store card or bank numbers.
        </p>
        <p>
          <strong>Website forms.</strong> When you send a message, apply to start a
          chapter, sign up for Lead To Succeed or join our newsletter, the details you
          enter are emailed to our team so we can reply.
        </p>
        <p>
          <strong>Technical data.</strong> Standard server logs (such as IP address and
          browser type) and the cookies needed to keep you signed in. We use Cloudflare
          Turnstile to protect our forms from bots. If something breaks, an error report
          helps us fix it.
        </p>
        <p>
          <strong>Visitor statistics.</strong> We use Vercel Web Analytics to count visits
          to our public pages, for example which pages are read and what kind of device is
          used. It does not use cookies, and it does not run inside the member portal.
        </p>
        <p>
          <strong>Google Analytics.</strong> Our public pages also use Google Analytics,
          loaded through Google Tag Manager. It sets cookies and sends Google
          information about your visit, such as the pages you view, your device and
          browser, and your approximate location. It does not load on sign-in pages or
          in the member portal. You can block its cookies in your browser settings, or
          use{" "}
          <a href="https://tools.google.com/dlpage/gaoptout">Google&rsquo;s opt-out add-on</a>.
        </p>
      </LegalSection>

      <LegalSection title="Children's privacy">
        <p>
          Our services are designed for parents, guardians, and program volunteers.
          We do not knowingly collect personal information directly from children
          under 13; information about students is provided by their parent or
          guardian, who consents to its use for program purposes at enrollment.
        </p>
        <p>
          A parent or guardian may review the information we hold about their student,
          ask us to correct it, or ask us to delete it at any time by emailing{" "}
          <LegalEmail />
          .
        </p>
      </LegalSection>

      <LegalSection title="How we use information">
        <p>We use the information above to:</p>
        <ul>
          <li>run the program: scheduling lessons, matching tutors, tracking practice and volunteer hours;</li>
          <li>communicate with members: portal messages, announcements, and the emails that accompany them;</li>
          <li>keep students safe, including leadership review of portal conversations;</li>
          <li>issue donation acknowledgments and volunteer service certificates;</li>
          <li>secure and improve the service.</li>
        </ul>
        <p>We do not sell personal information, and we do not use it for advertising.</p>
      </LegalSection>

      <LegalSection title="Who we share it with">
        <p>
          We share information only with the service providers that run our
          infrastructure: Supabase (database and authentication), Vercel (website
          hosting and visitor statistics), Resend (transactional email), PayPal (donation
          processing), Cloudflare (bot protection), Google (analytics), and Sentry (error reports). Each receives only what it needs to provide its
          service. We may also disclose information when required by law or to protect
          the safety of a child.
        </p>
      </LegalSection>

      <LegalSection title="Retention and deletion">
        <p>
          We keep account and program records while an account is active and for a
          reasonable period afterward for organizational record-keeping. Donation
          records are kept as required for nonprofit accounting. To request deletion of
          your account or your student&rsquo;s information, email{" "}
          <LegalEmail />
          .
        </p>
      </LegalSection>

      <LegalSection title="Security">
        <p>
          Data is encrypted in transit, access inside the portal is restricted by
          role, and database rules limit every user to the records they are entitled to
          see. No system is perfectly secure, but we design ours so that the least
          possible information is exposed if something goes wrong.
        </p>
      </LegalSection>

      <LegalSection title="Changes to this policy">
        <p>
          If we make material changes, we will update the date at the top of this page
          and notify active members through the portal.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          The Resonance Foundation ·{" "}
          <LegalEmail />
        </p>
        <p>
          See also our <Link href={routes.terms}>Terms of Service</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
