import Link from "next/link";
import { LegalPage } from "@/components/layout/legal-page";

export const metadata = { title: "Terms of Use" };

export default function TermsPage() {
  return (
    <LegalPage eyebrow="Using Lumina" title="Terms of Use" lastUpdated="August 12, 2026">
      <p>
        These Terms of Use govern access to Lumina. By creating an account or using the service, you agree to use
        Lumina responsibly and in accordance with these terms, the Community Guidelines, and the rights of third-party
        content providers. If you do not agree, do not use the service.
      </p>

      <h2>1. Purpose of Lumina</h2>
      <p>
        Lumina is a Scripture reading, study, reflection, and Christian community application. It provides software
        tools and educational features; it is not a church, pastoral authority, counseling service, emergency service,
        or provider of medical, legal, financial, or other professional advice.
      </p>

      <h2>2. Accounts and security</h2>
      <p>
        You are responsible for providing accurate account information, safeguarding your password and devices, and
        activity performed through your account. Do not share access in a way that bypasses account restrictions or
        impersonates another person. Lumina may restrict or deactivate accounts when necessary to protect users,
        enforce these terms, respond to abuse, or maintain service integrity.
      </p>

      <h2>3. Scripture text, audio, and third-party resources</h2>
      <p>
        Bible translation and audio availability depends on the licenses and content made available to the configured
        API.Bible account and on the terms of each rights holder. Some versions, books, or chapters may not include
        audio. Public-domain World English Bible content may be used for fallback reading and selected internal study
        workflows. Copyright notices and required attribution remain with their respective owners.
      </p>
      <p>
        Discover may link to resources hosted by third parties. Those sites and resources are governed by their own
        terms, licenses, availability, and privacy practices. Lumina does not claim ownership of third-party Scripture,
        media, books, videos, podcasts, or linked resources.
      </p>

      <h2>4. Community conduct</h2>
      <p>
        Community features are for thoughtful discussion, encouragement, prayer, and Scripture-related interaction.
        You must not use Lumina to harass, threaten, exploit, deceive, dox, impersonate, distribute unlawful or
        infringing material, evade moderation, or expose another person’s private information without permission.
      </p>
      <p>
        Community visibility controls are part of the service, but users remain responsible for what they choose to
        publish. Review the <Link href="/community/guidelines">Community Guidelines</Link> before participating.
      </p>

      <h2>5. Your content</h2>
      <p>
        You retain responsibility for content you create or upload. By posting content to a shared area of Lumina, you
        grant Lumina the limited permission needed to store, process, display, transmit, moderate, and reproduce that
        content within the service according to your selected visibility and the operation of features such as
        comments, reposts, moderation, and reports. This permission exists only as needed to operate and protect the
        service and does not transfer ownership of your original content to Lumina.
      </p>

      <h2>6. Moderation</h2>
      <p>
        Lumina may review reports and take actions such as limiting participation, unpublishing content, closing
        replies, suspending Community access, or deactivating an account. Automated or manual moderation can make
        mistakes. Where the application provides an appeal mechanism, eligible users may request review of a
        moderation decision.
      </p>

      <h2>7. Ask Lumina and generated study assistance</h2>
      <p>
        AI-generated explanations can be incomplete, inaccurate, or reflect disputed interpretations. They are not
        Scripture, revelation, pastoral direction, or an authoritative statement of doctrine. Verify important claims
        against Scripture and trusted human teachers. Do not rely on Ask Lumina for emergencies or professional
        advice.
      </p>

      <h2>8. Acceptable technical use</h2>
      <p>
        Do not attempt to bypass authentication, access another user’s private data, abuse rate limits, probe the
        service for unauthorized access, interfere with availability, upload malicious files, scrape licensed content
        contrary to provider terms, or use the service in a manner that violates applicable law or third-party rights.
      </p>

      <h2>9. Availability and changes</h2>
      <p>
        Lumina may change, suspend, limit, or discontinue features, integrations, Bible versions, audio sources, or
        external services. Availability can also be affected by hosting limits, maintenance, provider outages,
        licensing changes, and technical failures. The service is provided on an “as available” basis to the extent
        permitted by applicable law.
      </p>

      <h2>10. Intellectual property</h2>
      <p>
        Lumina’s original application code, interface, branding, and original materials are protected by applicable
        intellectual-property rules except where an open-source license states otherwise. Third-party names,
        Scripture translations, logos, media, and linked resources remain the property of their respective owners.
        See <Link href="/copyright">Bible translations and copyright</Link> for additional attribution information.
      </p>

      <h2>11. Limitation and disclaimer</h2>
      <p>
        To the extent permitted by applicable law, Lumina is provided without a guarantee that every feature will be
        uninterrupted, error-free, complete, or suitable for every purpose. You are responsible for maintaining
        appropriate copies of information that is important to you and for evaluating study, Community, and
        third-party content before relying on it.
      </p>

      <h2>12. Privacy and updates to these terms</h2>
      <p>
        Use of personal information is described in the <Link href="/privacy">Privacy Policy</Link>. These terms may
        be revised as Lumina changes. The “Last updated” date identifies the current version. Continued use after a
        published update constitutes acceptance where permitted by law; if you do not accept an update, stop using
        the service.
      </p>
    </LegalPage>
  );
}
