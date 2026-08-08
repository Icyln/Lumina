# Lumina Community safety and moderation

Lumina Community is a calm, opt-in space for Scripture reflections, prayer requests, and one-to-one connection. It deliberately excludes public streaks, leaderboards, group chat, and other competitive mechanics.

## Participation boundary

- Signed-in readers may browse public posts before participating.
- A reader must accept the Community Guidelines once per account before posting, commenting, replying, reacting, reposting, voting, following, or messaging. The acceptance timestamp persists across later actions and sign-ins.
- Post visibility is Public, Followers, or Only me. Only-me posts are visible solely to their author and are never listed in administrator queues.
- Reading history, streaks, journals, notes, saved passages, plans, and other private study activity never appear on community profiles.
- A community suspension or ban limits Community participation only. It does not deactivate the user's Lumina reading account.

## Interaction safeguards

- Posts are limited to 2,000 characters and three submissions per ten minutes.
- Comments are limited to 1,000 characters and fifteen submissions per ten minutes.
- Hearts, unique reposts, poll votes, follows, reports, messages, and appeals have separate rate limits.
- Replies are limited to one visible nesting level so conversations remain readable and moderation targets stay clear.
- Posts accept up to four JPG/PNG/WebP images at 5 MB each or one genuine MP4/WebM video up to 25 MB. Images are decoded, resized, re-encoded to WebP, and stripped of metadata.
- A post or comment with more than two links or an extreme repeated-character pattern enters `UNDER_REVIEW` and creates an automated moderation queue item.
- Users can report posts, comments, or a specific received message privately. Duplicate reports within 24 hours are rejected.
- Blocking removes follows in both directions and hides each person's Community content and profile from the other. The blocked person is not notified.
- Direct messaging opens only between mutual followers. Messages are visible to administrators only when a participant reports the specific message; conversation history is not exposed.
- Community notifications are grouped by event type and destination for thirty minutes to avoid bursts.
- Reposting is internal to Lumina. One account creates at most one repost per post and can remove it again.
- Forum topics use the same reporting, blocking, comment, reply, and moderation rules as feed posts. Admin can pin topics, close replies, or pause categories.
- Official Admin posts are visibly labeled. Admin may publish announcements, notices, insights, and polls, and may optionally notify active users.
- Profile photos use user-specific delivery URLs and are visible to other signed-in Community users. Blocking also prevents photo delivery between those accounts.

The in-memory rate limiter is appropriate for one application process. A multi-instance production deployment should replace it with a shared Redis or database-backed limiter.

## Administrator controls

Community moderation is inside **Admin → Content Management → Community moderation**, preserving the focused three-item admin navigation.

Administrators can:

- review user reports and automated review items;
- mark a report reviewing, resolved, or dismissed;
- hide, remove, or restore content;
- warn, suspend, ban, or restore Community access;
- select a suspension duration;
- record a user-visible reason for every action;
- approve or deny appeals.

Content removal is soft deletion. Reports, moderation actions, decisions, and appeals remain available as an audit trail.

## Recommended operating practice

- Publish a moderator response-time target and escalation path before public launch.
- Use at least two trained moderators once activity grows.
- Review automated flags instead of treating them as proof of wrongdoing.
- Keep report identities private.
- Document urgent-harm escalation separately; Lumina Community is not an emergency service.
- Periodically audit rate-limit thresholds, false-positive review items, suspensions, bans, and appeal outcomes.
