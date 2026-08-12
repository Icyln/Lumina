import { LegalPage } from "@/components/layout/legal-page";

export const metadata = { title: "Bible Translations and Copyright" };

export default function CopyrightPage() {
  return (
    <LegalPage eyebrow="Attribution & licensing" title="Bible Translations and Copyright" lastUpdated="August 12, 2026">
      <p>
        Lumina combines original application features with Scripture and learning resources supplied under
        public-domain, licensed, or third-party terms. Ownership and license requirements remain with the applicable
        rights holders.
      </p>

      <h2>World English Bible</h2>
      <p>
        Lumina uses the World English Bible (WEB) as a public-domain fallback for supported reading and for selected
        internal workflows that require public-domain Scripture context. Public-domain status does not imply that Lumina
        owns the underlying biblical text or that every similarly named translation has the same status.
      </p>

      <h2>API.Bible text and audio</h2>
      <p>
        Other Bible text and audio may be supplied through{" "}
        <a href="https://api.bible" target="_blank" rel="noreferrer">
          API.Bible
        </a>{" "}
        according to the access granted to Lumina’s configured API account and the license attached to each Bible or
        audio Bible. The reader displays translation names and provider-supplied copyright notices where available.
        API.Bible content must be used in the format and under the conditions allowed by the applicable provider and
        rights holder.
      </p>
      <p>
        <strong>Audio availability is not universal.</strong> A Bible version may support text but not audio, and an
        audio edition may cover only certain books or chapters. Lumina displays audio only when a compatible source is
        available and will expand support as additional compatible and properly licensed audio sources become available.
      </p>

      <h2>Discover resources</h2>
      <p>
        Discover organizes links and metadata for selected external Christian resources. Linked videos, podcasts,
        articles, books, cover images, trademarks, and publisher names remain owned by their respective publishers and
        creators. Unless a resource is explicitly hosted by Lumina under an appropriate license, selecting it opens or
        references the official third-party source rather than creating a new copy of the work.
      </p>

      <h2>User and Community uploads</h2>
      <p>
        Users must upload only media they created, are authorized to use, or are otherwise legally permitted to share.
        Uploading content does not transfer ownership to Lumina, but the service needs limited technical permission to
        store, process, display, and deliver the upload as described in the Terms of Use and according to its selected
        visibility.
      </p>

      <h2>Copyright concerns</h2>
      <p>
        If you believe material available through a Lumina deployment infringes your rights, contact the deployment
        operator through its published private contact channel and identify the material, the right you believe is
        affected, and enough information to locate the content. Third-party content hosted elsewhere should also be
        addressed to the applicable publisher or hosting provider.
      </p>

      <h2>Provider requirements can change</h2>
      <p>
        Scripture licenses, attribution requirements, available translations, and audio catalogs can change over time.
        Lumina may remove or alter access to content when required by a provider, rights holder, license, or applicable
        law.
      </p>
    </LegalPage>
  );
}
