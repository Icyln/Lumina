# Lumina Community safety and moderation

Lumina Community is a calm, opt-in space for Scripture reflections, prayer requests, and one-to-one connection. It deliberately excludes public streaks, leaderboards, group chat, and other competitive mechanics.

## Participation boundary

- Signed-in readers may browse public posts before participating.
- A reader must accept the Community Guidelines before posting, commenting, replying, reacting, reposting, voting, following, or messaging.
- Post visibility is Public, Followers, or Only me. Only-me posts are visible solely to their author and are not listed in administrator queues.
- Reading history, streaks, journals, notes, saved passages, plans, and other private study activity do not appear on community profiles.
- A Community suspension or ban limits Community participation only; it does not deactivate the reading account.
- The optional shared portfolio demo is read-only and cannot create or mutate Community data.

## Interaction safeguards

- Posts are limited to 2,000 characters and three submissions per ten minutes.
- Comments, reactions, follows, reports, messages, votes, and appeals have separate limits.
- Rate-limit counters live in PostgreSQL, so limits are shared across multiple application instances.
- Replies are limited to one visible nesting level.
- Community media allows up to four JPG/PNG/WebP images (5 MB source limit each) or one MP4/WebM video up to 25 MB.
- Browser image uploads are decoded, resized, re-encoded to WebP, and stripped of original metadata before direct upload to a Cloudinary authenticated media storage.
- Video is uploaded directly to Cloudinary authenticated media storage rather than passing through the Next.js request body.
- The server verifies stored media type/size before associating the object with a post.
- A post/comment with more than two links or an extreme repeated-character pattern enters `UNDER_REVIEW`.
- Duplicate reports within 24 hours are rejected.
- Blocking removes follows in both directions and hides each person's Community content/profile from the other.
- Blocking also prevents profile-photo delivery. The profile-photo route performs the block check before it loads photo metadata or generates a signed storage URL.
- Direct messaging opens only between mutual followers. Administrators can see a message only when a participant reports that specific message.
- Community notifications are grouped to avoid bursts.
- Reposting is internal to Lumina and unique per account/post.
- Forum topics use the same reporting, blocking, reply, and moderation rules as feed posts.
- Official Admin posts are labeled and can optionally notify active users.

## Media privacy model

Uploaded assets use Cloudinary's `authenticated` delivery type, so ordinary unsigned asset URLs do not expose the originals. Community/profile media requests first pass through Lumina's authentication, visibility, and blocking checks; authorized requests receive a five-minute signed Cloudinary download URL.

Signed download URLs are bearer links until they expire, so expirations are intentionally short. Browser uploads are also signed server-side for a specific generated public ID, while the Cloudinary API secret remains server-only.

## Administrator controls

Administrators can review reports/automated review items, resolve/dismiss reports, hide/remove/restore content, warn/suspend/ban/restore Community access, record user-visible reasons, and approve/deny appeals.

Content removal is soft deletion. Reports, moderation actions, decisions, and appeals remain available as an audit trail.

## Recommended operating practice before a real production launch

- Publish moderator response-time and escalation expectations.
- Add trained moderators as activity grows.
- Review automated flags instead of treating them as proof.
- Keep reporter identities private.
- Add a documented urgent-harm escalation process; Community is not an emergency service.
- Add malware/content scanning for user-uploaded media before high-volume public launch.
- Add formal observability and alerts for rate limiting, storage errors, moderation backlogs, and authentication failures.
- Periodically audit thresholds, false positives, suspensions, bans, and appeal outcomes.
