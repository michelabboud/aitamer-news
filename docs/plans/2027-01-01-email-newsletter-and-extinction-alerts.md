# Morning Leash newsletter and extinction alerts by email

Status: draft for Michel's decision. Nothing is built, and no `PLAN.md` row marks this approved. Written 2027-01-01 against `main` at a45c4c3.

## Why

`docs/bestiary.md` lists both under "Not built yet", and `BACKLOG.md` (2026-09-25) says what they wait for: a subscriber store, bulk sending and Michel's approval. They share the sign-up form, the store, the sender and the unsubscribe link, so one plan covers both.

## What exists today

- Stories, habitats, wildness ratings and shutdown dates (`sunset` in a post's frontmatter, shown on `/extinction-watch/`) are already structured data. Seven posts carry a `sunset` date today.
- RSS and JSON feeds for the whole site, each habitat and each subsection. There is no email list, and `privacy.astro` says so.
- The contact Worker can send mail only to the desk.

## Scope

1. **Sign-up:** a form with an email address and two boxes, "Morning Leash" and "Extinction alerts". A confirmation mail must be opened before anything else is sent.
2. **Morning Leash:** one issue built from published posts, with the title, summary, wildness rating and link of each. It adds no new writing by default.
3. **Extinction alerts:** a mail when a shutdown date is added or moved, and a reminder before the date.
4. **Leaving:** a one-click unsubscribe in every mail, and deletion of the address.

**Out of scope:** sponsor slots in the mail, per-reader recommendations, open and click tracking, and importing any existing list.

## Design

- One new Worker with a D1 table: address, chosen lists, confirmed date, and a random token for confirming and leaving. Nothing else about the reader.
- The build writes one public JSON file per issue from the same published-post filter the feeds use. The Worker sends from that file, so a draft, scheduled or withdrawn post cannot appear.
- Each send is recorded per issue and address, so a retry never sends the same issue twice.
- The form reuses the contact form's pattern: Turnstile, an origin check, rate limits, and a plain form that works without JavaScript.
- Mail is plain and light: text plus simple HTML, no tracking pixel, and links without reader ids.

## The sender

The backlog note says that Cloudflare Email sends only to verified addresses. That has changed. Its [Email Service](https://developers.cloudflare.com/email-service/platform/limits/) now sends to any recipient on the Workers Paid plan, with [3,000 mails a month included, then $0.35 per 1,000](https://developers.cloudflare.com/email-service/platform/pricing/). Its documentation describes the service as transactional and, in the pages read for this plan, does not say whether a newsletter is allowed. It does not process unsubscribe links either. So the choice is:

| Sender | For | Against |
|---|---|---|
| Cloudflare Email Service | Same platform, no new vendor | Ask Cloudflare first whether a newsletter is allowed. New accounts start with a low daily quota |
| A newsletter or bulk-mail provider | Built for lists, with bounce and complaint handling | A new vendor holds reader addresses, which the privacy page must name |

Google asks [anyone sending more than 5,000 mails a day to Gmail](https://support.google.com/mail/answer/81126) for SPF, DKIM, DMARC and one-click unsubscribe. This plan meets all four from the first issue, whatever the volume.

## Steps

1. Choose the sender and confirm its terms in writing. ADR for the store and the sender.
2. Issue builder and its JSON contract, with tests. Read several issues by hand before any mail exists.
3. Subscriber Worker with confirmation and unsubscribe, tested with Michel's own addresses only.
4. Form, privacy text and a page that explains the mail, behind a flag that ships off.
5. First real issue, sent only after Michel approves it.

## Done when

- An unconfirmed address never gets an issue, and an unsubscribed one never gets another.
- Running the same send twice sends each issue once.
- A test shows that a draft, scheduled or withdrawn post cannot be in an issue.

## Decisions for Michel

1. **Rhythm:** every morning, as the name says, or once a week to start?
2. **Sender:** Cloudflare, if it allows newsletters, or a list provider?
3. **Order:** both mails together, or extinction alerts first, since they are rarer and simpler?
4. **Approval:** does each issue wait for a person, or go out by itself after a trial period?
5. **Postal address:** some anti-spam laws ask for one in the footer. Which address may be public?
