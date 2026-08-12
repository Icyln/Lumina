import { LegalPage } from "@/components/layout/legal-page";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <LegalPage eyebrow="Your information" title="Privacy Policy" lastUpdated="August 12, 2026">
      <p>
        This Privacy Policy explains how Lumina handles information when you create an account, read Scripture, use
        study tools, participate in Community, upload media, or use optional integrations. It describes the current
        portfolio/non-commercial deployment of Lumina and should be read together with the Terms of Use.
      </p>

      <h2>Information Lumina processes</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <strong>Account information:</strong> name, email address, password hash, account role and status, profile
          details, preferences, and security-related account records.
        </li>
        <li>
          <strong>Private reading and study data:</strong> reading progress, reading sessions, plan progress,
          highlights, bookmarks, notes, journal entries, memory-review records, goals, saved resources, and reader
          preferences.
        </li>
        <li>
          <strong>Community information:</strong> posts, comments, reactions, follows, blocks, polls, messages, reports,
          appeals, moderation records, and the visibility choices you apply to Community content.
        </li>
        <li>
          <strong>Uploaded media:</strong> profile photos, Community media, and resource-cover uploads, together with
          technical metadata needed to validate, store, and deliver those files.
        </li>
        <li>
          <strong>Device and service information:</strong> a signed HTTP-only session cookie and limited browser storage
          used for preferences such as theme, selected Bible version, reader position, optional AI-study opt-in, and
          API.Bible fair-use measurement identifiers when required by the Scripture provider.
        </li>
      </ul>

      <h2>How information is used</h2>
      <p>
        Lumina uses this information to authenticate accounts, provide private reading and study features, save your
        progress, operate Community features, enforce visibility and blocking choices, moderate abuse, deliver media,
        protect the service from misuse, and maintain application reliability. Lumina does not currently run third-party
        advertising or marketing analytics, and it does not sell user data.
      </p>

      <h2>Private study and Community are separate</h2>
      <p>
        Journal entries, verse notes, highlights, bookmarks, memory-review activity, goals, and normal reading progress
        are private account data and are not automatically published to Community. Community content is shared according
        to the visibility option you choose, such as Public, Followers, or Only me. Direct messages are intended for the
        conversation participants, subject to safety and moderation features described in the Community Guidelines.
      </p>

      <h2>Media storage</h2>
      <p>
        Lumina uses authenticated Cloudinary storage for supported uploads. The application generates signed delivery
        URLs when media needs to be displayed. Profile photos may be shown to other signed-in users where the product
        displays your profile or Community identity, subject to blocking and account-status rules. Do not upload highly
        sensitive documents or media you do not have permission to share.
      </p>

      <h2>Optional Ask Lumina study assistance</h2>
      <p>
        Ask Lumina is optional. When you enable it and submit a question, Lumina sends the question, Bible reference,
        and separately sourced public-domain World English Bible context to Groq for model processing. The selected text
        from licensed API.Bible translations is not used as the AI prompt context. Do not include confidential, medical,
        financial, legal, or other sensitive personal information in AI study questions.
      </p>

      <h2>Service providers</h2>
      <p>Lumina relies on service providers to operate the deployed application, including:</p>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <a href="https://vercel.com/legal/privacy-notice" target="_blank" rel="noreferrer">
            Vercel
          </a>{" "}
          for application hosting and server execution.
        </li>
        <li>
          <a href="https://neon.com/security" target="_blank" rel="noreferrer">
            Neon
          </a>{" "}
          for managed PostgreSQL database infrastructure in production.
        </li>
        <li>
          <a href="https://cloudinary.com/privacy" target="_blank" rel="noreferrer">
            Cloudinary
          </a>{" "}
          for authenticated image and video storage and delivery.
        </li>
        <li>
          <a href="https://api.bible/terms-and-conditions" target="_blank" rel="noreferrer">
            API.Bible
          </a>{" "}
          when licensed Scripture text or audio is requested.
        </li>
        <li>
          <a href="https://console.groq.com/docs/legal" target="_blank" rel="noreferrer">
            Groq
          </a>{" "}
          only when the optional Ask Lumina feature is used.
        </li>
      </ul>
      <p>
        These providers process information under their own terms and privacy practices. Their infrastructure may
        process data in regions different from your own.
      </p>

      <h2>Security</h2>
      <p>
        Lumina stores passwords as one-way hashes rather than readable passwords, uses signed HTTP-only session cookies,
        validates write permissions on the server, applies rate limits to sensitive endpoints, and uses authenticated
        media delivery. No online service can guarantee absolute security, so use a unique password and protect access
        to your email account and devices.
      </p>

      <h2>Retention and your choices</h2>
      <p>
        Data is retained while it is needed to operate the account, provide requested features, maintain safety and
        integrity, or satisfy applicable obligations. Where controls are available, you can remove individual notes,
        bookmarks, journal entries, uploaded profile photos, saved resources, Community content, follows, and blocks.
        You can also disable Ask Lumina and change reader preferences from the application.
      </p>
      <p>
        Lumina does not currently expose a self-service full-account deletion workflow. If a deployment operator offers
        a private support/contact channel, account-access, correction, export, or deletion requests should be made
        through that channel. Rights can vary by jurisdiction and may be subject to verification and lawful exceptions.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        This policy may be updated when Lumina adds features, changes service providers, or changes how information is
        processed. The date at the top of this page identifies the current version. Material changes should be
        communicated through the application or the project’s published release information when appropriate.
      </p>
    </LegalPage>
  );
}
