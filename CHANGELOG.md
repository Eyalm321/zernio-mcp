# Changelog

## 3.0.0 (2026-12-26)

Major version: seven tools are gone, and many inputs are renamed or newly required.

### Read first: calls that now spend money, delete data or reach people
Most of these failed on every call in 2.8.0, because the request was not one the API reads. They work now. If an agent uses this server, have your client ask you before each of them.

- **Money**
  - `zernio_boost_post` and `zernio_create_ad` put an ad live at once with `status: ACTIVE`. `PAUSED` creates it on hold. `zernio_create_ad` had no `status` before, so the API's own default applied: live at once.
  - `zernio_update_campaign_status` can activate a campaign, and `zernio_update_ad` can activate an ad or raise its budget.
  - `zernio_purchase_whatsapp_phone_number` buys a number that is billed every month.
- **Data deleted for good**
  - `zernio_update_facebook_page` switches the Page, and Zernio then deletes what it stored for the old one: conversations, messages, contacts, synced posts and follower history. Switching back does not restore it.
  - `zernio_delete_whatsapp_contact` deletes the whole contact, with every channel it has.
  - `zernio_update_queue_slot` replaces all slots of a queue, and `zernio_delete_queue_slot` deletes the queue.
  - `zernio_delete_automation`, `zernio_delete_webhook`, `zernio_delete_gmb_media`, `zernio_delete_gmb_place_action`, `zernio_delete_whatsapp_flow`, `zernio_delete_whatsapp_group` and `zernio_delete_whatsapp_template` send the request the API reads.
  - `zernio_update_gmb_food_menus` removes every menu you leave out from the public Google listing, and `zernio_set_messenger_menu` replaces the whole menu.
  - `zernio_update_whatsapp_template` replaces the whole template, buttons and media included. This tool cannot put those back.
  - `zernio_remove_whatsapp_group_participants` removes people from a group.
- **Posts and messages**
  - `zernio_send_broadcast` and `zernio_schedule_broadcast` can reach many people, now that `zernio_add_broadcast_recipients` can fill a broadcast. A message that is sent stays sent.
  - `zernio_send_whatsapp_flow_message` sends a message, `zernio_enroll_contact_in_sequence` starts a series of them, and `zernio_create_automation` and `zernio_update_automation` set up automatic replies to comments.
  - `zernio_publish_post_now` and `zernio_reddit_submit_post` publish at once. `zernio_approve_post` lets a waiting post go out.
  - `zernio_activate_sequence` starts the messages to everyone enrolled in a sequence. It sends the same request as before, but sequences can be created and filled now.
  - `zernio_add_whatsapp_group_participants` puts people into a group.
  - `zernio_update_post_metadata` changes a video already published, its privacy too: it can make a private YouTube video public.
  - `zernio_twitter_like` and `zernio_reddit_upvote` act in public under the account's name, and `zernio_switch_linkedin_organization` changes who later posts go out as.
- **Access, and data that leaves the account**
  - `zernio_create_invite_token` makes a link that lets whoever holds it into the team.
  - `zernio_create_webhook` and `zernio_update_webhook` send events, messages among them, to any `https://` address.
  - `zernio_connect_whatsapp` moves the account's events to Zernio at once: a callback URL set before stops getting them.

### Added
- `zernio_add_broadcast_recipients` puts recipients on a broadcast draft, by contact ID, phone number or the draft's segment. Without it no broadcast made here could be sent (#67).
- `zernio_get_broadcast_recipients` takes `status` and `skip`, and says that it answers one page at a time.
- `zernio_send_broadcast` and `zernio_schedule_broadcast` say to check the message and the whole recipient list and to get the user's OK first. `zernio_cancel_broadcast` says that messages already sent stay sent.

### Removed
- Seven tools whose endpoint the API does not have, so no call can work (#64):
  - `zernio_trigger_whatsapp_flow`: use `zernio_send_whatsapp_flow_message`.
  - `zernio_bulk_update_whatsapp_contacts`: use `zernio_update_whatsapp_contact`, one contact at a time.
  - `zernio_list_media`, `zernio_delete_media`, `zernio_list_post_labels`, `zernio_update_profile` and `zernio_sync_ads`: we know of no replacement in the API.

### Input changes
- The queue tools take `profileId`, and `queueId` for one queue: the API has named queues of weekly slots, not single slots with an ID. `zernio_create_queue_slot` takes `name`, `timezone` and `slots` (`[{dayOfWeek, time}]`). `zernio_update_queue_slot` takes `timezone` and `slots`, which replace the queue's whole list. `zernio_preview_queue` takes `count` instead of `days`.
- `zernio_update_queue_slot` and `zernio_delete_queue_slot` require `queueId`. Without it the API rewrites the profile's default queue, or deletes all of its queues.
- `zernio_validate_post` and `zernio_validate_post_content` take `platforms` (`[{platform, accountId}]`) and `mediaItems` (`[{type, url}]`) instead of `platform` and `mediaIds`. `zernio_validate_media` takes one `url` instead of `mediaIds`.
- `zernio_get_post_timeline` drops `accountId`, which the API does not take, and gains `fromDate` / `toDate`. `zernio_validate_post_length` drops `platform`: the answer covers every platform.
- Limits follow the API: `zernio_get_publishing_logs`, `zernio_search_reddit` and `zernio_get_reddit_feed` up to 100, `zernio_list_post_queue` up to 500.
- `zernio_create_contact`, `zernio_bulk_create_contacts`, `zernio_create_custom_field` and `zernio_create_sequence` require `profileId`; `zernio_create_sequence` also requires `platform`. A custom field's `type` is one of `text`, `number`, `date`, `boolean`, `select`, and `select` needs `options`.
- `phone` is gone from the three contact tools: the API has no such field. A phone number is a channel of the contact: `zernio_create_contact` takes `accountId`, `platform` and `platformIdentifier` for one, `zernio_bulk_create_contacts` takes `accountId` and a `platformIdentifier` per contact. All three gain `company`.
- `zernio_create_webhook` requires `name`. `zernio_update_webhook` and `zernio_test_webhook` require `webhookId`; the test takes one optional `event` instead of `events`. `zernio_get_webhook_logs` takes `success` or `failed` as `status`, and a `limit` up to 100. Create and update take only an `https://` URL.
- The webhook list, create and update tools leave the signing secret and the custom header values out of their answer. It has `hasSecret` and `customHeaderNames` instead.
- `zernio_list_sequences` drops `accountId`, which the API does not take, and gains `profileId`, `status`, `limit` and `offset`.
- `zernio_list_contact_tags` returns `{tags: [...]}`.
- Contacts and webhooks gain optional inputs: `tags`, `notes` and `displayIdentifier` (`zernio_create_contact`), `notes` (`zernio_update_contact`), `tags` and `displayIdentifier` per contact (`zernio_bulk_create_contacts`), `name` and `isActive` (`zernio_update_webhook`), `webhookId` (`zernio_get_webhook_logs`).
- `zernio_update_contact_field` takes a number or `true` / `false` as `value` too: the API wants the field's own type.
- The `title` of `zernio_reddit_submit_post` is at most 300 characters, and the `delayDays` of a sequence step cannot be negative.
- The comment automation tools take the API's fields: `keywords` instead of `triggerKeywords`, and `dmMessage` (the DM, Instagram and Facebook only) and `commentReply` (the public reply) instead of `replyMessage`. `zernio_create_automation` requires `profileId`. `zernio_list_automations` filters by `profileId` only. An empty `platformPostId` is refused: the API reads it as every post.
- `zernio_create_broadcast` requires `profileId` and `platform`, and takes `tags` and `isSubscribed` instead of `audienceType` and `tag`. `zernio_list_broadcasts` takes the API's `status` values: a sent broadcast is `completed`, not `sent`.
- `zernio_upload_media` takes `url` and `target`, the platform to prepare the file for, instead of `type` and `altText`. It returns a `url`, not a media ID.
- `zernio_update_post_metadata` requires `platform` (`youtube` or `facebook`) and changes a published video: title, description, tags, privacy, thumbnail and more. `labels` is gone.
- `zernio_list_reviews` drops `since`, which the API does not take, and its `limit` goes up to 50. `zernio_create_account_group` requires `accountIds`. `zernio_create_invite_token` requires `scope`, and `profileIds` when the scope is `profiles`.
- `zernio_switch_linkedin_organization` requires `accountType` (`personal` or `organization`), and `organizationName` beside `organizationId` for an organization. `zernio_update_facebook_page` takes `pageId`, the Page to switch to, instead of `settings`. **It now really switches the Page, and Zernio then permanently deletes what it stored for the old one** (conversations, messages, contacts, synced posts, follower history, place in account groups); switching back does not restore it. So it requires `deleteOldPageData: true`. To keep both Pages, connect the second one as its own account.
- `zernio_update_gmb_food_menus` takes `menus`, and `zernio_update_gmb_attributes` takes `attributes`, as a list instead of a JSON string. `zernio_delete_gmb_place_action` takes the link's resource `name` instead of `actionId`. `zernio_upload_gmb_media` and `zernio_create_gmb_place_action` take only the API's `category` and `actionType` values.
- `zernio_set_messenger_menu` takes one to three items, `zernio_set_instagram_ice_breakers` one to four questions of up to 80 characters, none of them empty.
- The tools that finish a connect take what the redirect carries: `tempToken` and `userProfile` (Facebook, Snapchat, LinkedIn), `tempToken` (Pinterest), `pendingDataToken` (Google Business, `zernio_get_pending_connection_data`), and `connectToken`, which the Snapchat and Pinterest lists require. `zernio_select_snapchat_profile` also requires `displayName`, and `zernio_select_linkedin_organization` requires `accountType`, with `organizationName` for an organization. `zernio_list_linkedin_organizations_for_connect` takes `organizationIds` instead of `profileId`.
- `zernio_get_connect_url` gains `headless` and `redirectUrl`. Only a headless connect hands out those tokens; without it Zernio shows its own selection page, as before.
- `zernio_connect_bluesky` takes `identifier` instead of `username`. `zernio_connect_whatsapp` takes `wabaId` instead of `businessAccountId`, requires `phoneNumberId` and gains `pin`. `zernio_connect_telegram_verify` and `zernio_check_telegram_connection` take only `code`.
- `zernio_boost_post` requires `adAccountId`, `name`, `goal`, `budgetAmount`, `budgetType` and `status`, and takes `endDate` instead of `duration`; `audienceId` is gone. **It spends money:** every call failed before, and now `ACTIVE` publishes the ad at once. `status` has no default, because the API's own default is to go live.
- `zernio_create_campaign` requires `adAccountId` and takes `goal` instead of `objective`, and `budgetAmount` (optional, whole currency units) instead of `budget`. The campaign is created paused. `zernio_update_campaign_status` requires `platform`.
- `zernio_create_ad` takes `interests` as `[{id, name}]` and requires `status` (`ACTIVE` or `PAUSED`): without it the API puts the ad live at once. `zernio_update_ad` takes `budgetAmount` and `budgetType` instead of `budget`.
- `zernio_create_ad` refuses a budget of zero or less, and `ageMin` / `ageMax` are 13 to 65 there and in `zernio_boost_post`, as in the API.
- `zernio_list_audiences` and `zernio_create_audience` require `adAccountId`; the second takes the API's audience types and their fields. `zernio_get_ad_interests` requires `accountId` and `query`.
- `zernio_update_whatsapp_business_profile` takes `about`, `websites` (a list, at most two) and `vertical` instead of `displayName`, `website` and `category`; the display name has its own tool.
- `zernio_create_whatsapp_template` and `zernio_update_whatsapp_template` gain `bodyExamples` and `headerExample`, the sample values of the variables. The update requires `body`, because the new content replaces the whole template, buttons and media included. The update and `zernio_get_whatsapp_template` gain `language`.
- `zernio_delete_whatsapp_template` requires `language` and deletes that one: without it the API deletes the template in every language.
- `zernio_purchase_whatsapp_phone_number` takes `profileId` and `country` instead of `accountId`, `countryCode` and `areaCode`, and gains `phoneNumber` and `allowMultiple`. It requires `purchaseIntentId`, a unique value per purchase: a retry with the same one cannot buy a second number. **It spends money:** every call failed before, and now it buys a number that is billed monthly.
- `zernio_list_whatsapp_phone_numbers` takes `profileId` and `status` instead of `accountId`. The tools that read or release one number take only `phoneNumberId`.
- `zernio_request_whatsapp_verification_code` takes `phoneNumberId` for a number bought through Zernio, or `accountId` for your own; `method` is optional. `zernio_verify_whatsapp_phone_number` drops `phoneNumberId`.
- `zernio_create_whatsapp_group` and `zernio_update_whatsapp_group` take `subject` instead of `name`, and gain `description` and `joinApprovalMode`. A new group has no `participants`: people join by its invite link. The participant and join request tools take `phoneNumbers` instead of `participants` and `requestIds`.
- `zernio_send_whatsapp_flow_message` takes `to` (a phone number), `cta` and `body` instead of `contactId`, and gains `header`, `footer`, `screen` and `draft`. `zernio_list_whatsapp_flows` and `zernio_get_whatsapp_flow` require `accountId`.
- `zernio_create_whatsapp_contact` and `zernio_import_whatsapp_contacts` also require `profileId`. The tools that read, update or delete one WhatsApp contact take only `contactId`.
- More optional inputs: `mediaType` (`zernio_get_tiktok_creator_info`), `boardName` and `playlistName` (the default board and playlist), `updateMask` (`zernio_update_gmb_food_menus`), `mediaFormat` and `description` (`zernio_upload_gmb_media`).
- New optional inputs: `all` (`zernio_list_queue_slots`), `active` (create and update a queue), `name`, `setAsDefault` and `reshuffleExisting` (`zernio_update_queue_slot`), `accountId` (`zernio_validate_subreddit`), `role` (`zernio_create_invite_token`), `status` and `skip` (`zernio_get_automation_logs`), `profileId`, `platform` and `skip` (`zernio_list_broadcasts`), `profileId`, `maxRating`, `hasReply`, `sortOrder` and `cursor` (`zernio_list_reviews`). `content` is optional in the two post checks.

### Fixed
- These tools called an endpoint the API does not have, so every call failed: `zernio_publish_post_now`, `zernio_approve_post`, `zernio_reject_post`, `zernio_get_post_approval_status`, `zernio_validate_post_content`, `zernio_list_post_queue`, `zernio_get_publishing_logs` (#64).
- These sent names the API does not read, or left out ones it requires: the six queue tools, `zernio_validate_post`, `zernio_validate_post_length`, `zernio_validate_media`, `zernio_validate_subreddit`, `zernio_search_reddit` (#64).
- These also called an endpoint the API does not have: `zernio_twitter_like`, `zernio_twitter_unlike`, `zernio_reddit_upvote`, `zernio_reddit_submit_post`, `zernio_list_webhooks`, `zernio_create_webhook`, `zernio_delete_webhook`, `zernio_list_contact_tags`, `zernio_add_contact_tag`, `zernio_remove_contact_tag`, `zernio_update_contact` (#64).
- `zernio_add_contact_tag` and `zernio_remove_contact_tag` read the contact's tags and write the whole list back: the API has no endpoint for one tag. Two changes to one contact at the same moment can overwrite each other.
- `zernio_twitter_unretweet`, `zernio_twitter_remove_bookmark` and `zernio_twitter_unfollow` send their IDs in the query, where the API reads them (#64).
- `zernio_create_sequence` and `zernio_update_sequence` send steps in the API's form (`order`, `delayMinutes`, `message.text`); `delayDays` stays the input. `zernio_enroll_contact_in_sequence` sends `contactIds` (#64).
- `offset` works in `zernio_list_sequence_enrollments` and `zernio_get_webhook_logs`: the API calls it `skip` and ignored the old name (#64).
- `zernio_update_webhook` could not name the webhook to change, so it never worked (#64).
- The Reddit tools say that Zernio answers 503 while Reddit blocks third-party apps.
- The six comment automation tools call `/v1/comment-automations`. The old path is another product of the API by now, so `zernio_delete_automation` could have deleted a workflow there (#64).
- `zernio_create_broadcast`, `zernio_update_post_metadata`, `zernio_create_account_group` and `zernio_create_invite_token` send what the API requires; without it every call failed, for an account group only when no accounts were given (#64).
- `zernio_upload_media` called an endpoint the API does not have (#64). `zernio_get_profile` still does, so it keeps failing: its fix follows in a later change.
- `zernio_get_tiktok_creator_info`, `zernio_set_messenger_menu`, `zernio_set_telegram_commands` and `zernio_set_instagram_ice_breakers` called such an endpoint too (#64).
- These sent names the API does not read, or left out ones it requires: `zernio_switch_linkedin_organization`, `zernio_update_facebook_page`, the default Pinterest board, YouTube playlist and subreddit tools, and the Google Business tools that change food menus, media, attributes and place actions (#64).
- `zernio_connect_bluesky`, `zernio_connect_whatsapp`, both Telegram status tools and the tools that list and select a Page, profile, location, organization or board during a connect left out tokens or fields the API requires, so they could not finish a connect (#64).
- The Facebook and LinkedIn lists send their token in a header, so it stays out of request logs.
- `zernio_list_facebook_pages_for_connect` leaves the access token of each Page out of its answer.
- `zernio_boost_post`, `zernio_create_campaign`, `zernio_update_campaign_status`, `zernio_list_audiences`, `zernio_create_audience` and `zernio_get_ad_interests` left out fields the API requires, so every call failed. `zernio_update_ad` sent the budget, and `zernio_create_ad` the interests, in a form the API does not read (#64).
- The WhatsApp template, phone number, group, flow and profile tools sent names the API does not read, or left out ones it requires; `zernio_upload_whatsapp_flow_json` called an endpoint the API does not have (#64).
- The WhatsApp contact tools use `/v1/contacts`, the contacts of the documented API, so their IDs also work in the other contact tools. `zernio_delete_whatsapp_contact` therefore deletes the whole contact, with every channel it has (#64).
- `zernio_get_account_health` with an `accountId` checks that account; the API ignored the ID and returned every account (#64).
- Seven more descriptions follow the API: `zernio_request_whatsapp_verification_code` (Zernio may replace a number Meta refuses), `zernio_import_whatsapp_contacts` (refused contacts are in `errors`), `zernio_get_whatsapp_flow_json` (a download URL, not the JSON), `zernio_update_whatsapp_flow` (drafts only), `zernio_set_whatsapp_display_name` (Meta reviews it), `zernio_delete_whatsapp_template` (the name is blocked for 30 days) and `zernio_create_campaign` (not for AppLovin) (#64).
- `zernio_invite_user` says that the API's documentation does not have its call, and names `zernio_create_invite_token` as the documented way (#64).
- Eight tools now say what the API warns about, such as data that is deleted for good or a step that cannot be undone: `zernio_disconnect_account`, `zernio_connect_whatsapp`, `zernio_publish_whatsapp_flow`, `zernio_deprecate_whatsapp_flow`, `zernio_unpublish_post`, `zernio_delete_contact`, `zernio_delete_ad` and `zernio_remove_user`. What they do has not changed (#64).

### Maintenance
- `vitest` 5.1.2 and `@types/node` 22.20.7 (dev only, #59).
- CI and publish workflows use `actions/setup-node` 7.2.0 (#62).

## 2.8.0 (2026-12-24)

### Input changes
- `zernio_get_linkedin_post_analytics` and `zernio_get_linkedin_post_reactions` now require `urn`; `zernio_get_linkedin_mentions` now requires `url`. Their old calls lacked a parameter the API requires.
- Inputs that had no effect are gone: the date range of `zernio_get_posting_frequency` and `zernio_get_usage_stats`, and `postId` of `zernio_get_content_decay`.

### Fixed
- Date ranges reach the API. These tools sent `dateFrom` / `dateTo`, names the API ignores, so it answered with its default range (30 days, 90 days, ...) and no error. Their inputs keep their names; the request now carries `fromDate` / `toDate`: `zernio_get_google_business_performance`, `zernio_get_post_analytics`, `zernio_get_follower_analytics`, `zernio_get_daily_metrics`, `zernio_get_instagram_insights`, `zernio_get_youtube_analytics`, `zernio_get_youtube_demographics`, `zernio_get_linkedin_analytics`, `zernio_get_ad_analytics` (#61).
- `zernio_get_google_business_keywords` sends `startMonth` / `endMonth`: the API reports keywords by whole month, so a full date counts as its month (#61).
- `zernio_get_posting_frequency` and `zernio_get_usage_stats` no longer offer a date range: their endpoints have none, and the inputs never had an effect (#61).
- `zernio_get_linkedin_post_analytics` and `zernio_get_linkedin_post_reactions` take the post's `urn`, which the API requires; reactions also takes `limit` / `cursor`. They sent a date range and a `postId` instead, neither of which the API takes (#61).
- `zernio_get_linkedin_mentions` takes the `url` the API requires and says what it does: it turns a LinkedIn URL into @mention markup; it never listed mentions of a page (#61).
- `zernio_get_content_decay` drops `postId`: the API reports an account's posts together and ignored it. `zernio_get_post_timeline` covers one post (#61).

### Maintenance
- The lock file moves `cross-spawn` to 7.1.2 (#60).

## 2.7.0 (2026-12-09)

### Fixed
- `zernio_edit_published_post` sends the `platform` the edit API requires (every call returned 400 without it), takes an optional `accountId` for posts published to several accounts on one platform, and makes `content` required. Its `mediaIds` input is gone: the API edits text only, on every platform. The description lists each platform's limits (#53).

### Security
- Hardened request paths: every id put into a path is percent-encoded and validated, and the client sends requests only under `/api/v1/`.

### Maintenance
- `npm run dev` builds with `tsc` and runs `dist/index.js` instead of `ts-node`, which needs the TypeScript JS API that TypeScript 7 no longer ships. `ts-node` leaves devDependencies. The published package is unchanged.
- Builds with TypeScript 7.0.2 (#19).
- The test toolchain's `vite` is pinned to 8.3.8 by an override (CVE-2026-140097; dev only, not in the published package) (#54).
- CI and publish workflows pin `actions/checkout` and `actions/setup-node` to commit SHAs (#52).

## 2.6.0 (2026-11-26)

### Changed
- `zernio_update_post` refuses new content with a facebook.com / fb.watch link when the post targets Facebook without its own Facebook text (Graph 1609008), as `zernio_create_post` does. It reads the post's targets only when the new text has such a link.
- A Facebook target whose `customContent` is an empty string is checked against the post text, matching what Zernio publishes.
- `zernio_get_post_metrics` `platform` takes only the platforms the API lists.

### Fixed
- `zernio_bulk_upload_posts` works: it sent a JSON `{posts: [...]}` body, but `POST /v1/posts/bulk-upload` takes a CSV file (multipart/form-data), so it always failed. Its input changes to `rows` (one object per post, keys are the CSV columns: `post_content`, `platforms`, `profiles`, `schedule_time`, `tz`, `is_draft`, `custom_content_<platform>`, ...) or `csvPath` (a local CSV), plus `dryRun`. A facebook.com / fb.watch link in a row's Facebook text is refused before upload, as in `zernio_create_post`.
- The Facebook-link refusal names a field each tool can change: `content` for `zernio_update_post`, the source post for `zernio_duplicate_post`, the row's `custom_content_facebook` (or `post_content`) for `zernio_bulk_upload_posts`. It named `customContent`, which none of the three takes.
- README lists all 276 tools once each (`zernio_upload_media_from_file` was missing, `zernio_get_webhook_logs` was listed twice, the WhatsApp Business count was short); the package description says 276 tools too.
- `zernio_duplicate_post` works: it called `POST /v1/posts/{id}/duplicate`, which Zernio does not have (`endpoint_not_found`), so it always failed. It now reads the post and creates a draft with the same text, media, targets (custom text and media kept), tags and title, without a schedule, and refuses a facebook.com link in the Facebook text like `zernio_create_post`.

## 2.5.0 (2026-11-23)

### Added
- `zernio_sync_external_post` (`POST /v1/posts/sync-external`) and `zernio_get_post_metrics` (`GET /v1/metrics/posts`): pull a post made outside Zernio, such as a Facebook reel shared by hand, and read its metrics, which `zernio_get_post_analytics` did not show (#31).

### Changed
- `zernio_create_post` refuses a facebook.com / fb.watch link in the text of a Facebook target before publishing. Facebook rejects such posts (Graph 1609008) and has no reshare API, so the post used to fail after counting against usage; the tool description now says so (#30).

### Fixed
- `zernio_update_gmb_location_details` sends `regularHours` / `specialHours` times as Google `TimeOfDay` objects (`{hours, minutes}`); Google refused the `HH:MM` strings it passed through, so every hours update failed. The tool still takes `HH:MM`.

## 2.4.1 (2026-11-22)

### Fixed
- `zernio_list_commented_posts` `sortBy` takes the API's values `date` or `comments`, and `zernio_list_reviews` `sortBy` takes `date` or `rating` (`/v1/inbox/comments`, `/v1/inbox/reviews`). The old `recent` and `mostCommented` names were not API values, so a sorted call could not sort as asked; they are now refused by the schema (#37).

## 2.4.0 (2026-11-22)

### Changed
- Requires Node 22 or later (`engines.node >=22`); Node 20 reached end of life in April 2026. CI tests Node 22 and 24; the publish workflow's build and GitHub Packages jobs run on Node 22 (the npm job stays on Node 24 for trusted publishing). `@types/node` follows the lowest supported major (^22).

### Fixed
- `zernio_get_post_comments` pages: it takes `limit` (1-100, default 25) and `cursor`, so threads longer than one page can be read in full (#32). It also takes the API's `commentId` (replies to one comment), `subreddit` and `view` (`summary`) parameters.

### Maintenance
- `vitest` 4.1.12 → 5.1.0 (dev only, #20).

## 2.3.1 (2026-11-18)

### Fixed
- `zernio_list_ad_accounts` takes the `accountId` the API requires (`GET /v1/ads/accounts`), so it no longer always fails with 400 `accountId is required`. It also takes the optional `adAccountId`, `limit`, `inScopeOnly` and `live` filters.

## 2.3.0 (2026-11-17)

### Fixed
- `zernio_update_gmb_location_details` now matches Zernio's `PUT /v1/accounts/{accountId}/gmb-location-details` (Google `locations.patch`): `locationId` goes in the query string, `updateMask` is built from the fields given (or passed explicitly), and the fields use Google's shapes: `title`, `description` (sent as `profile.description`), `websiteUri`, `phoneNumbers`, `regularHours.periods[]`, `specialHours.specialHourPeriods[]`, `storefrontAddress` and `categories`. Times are checked as HH:MM and days as MONDAY..SUNDAY. The old `name`, `address`, `phone`, `hours` and `website` arguments are gone: the API never accepted them, so no call that used them could succeed (#25). A call with no fields is rejected before any request.

### Added
- `zernio_get_gmb_location_details` takes an optional `readMask` (e.g. `regularHours,specialHours`) to return only those fields.

## 2.2.1 (2026-11-16)

### Security
- `hono` 4.13.14 → 4.13.16 and `@hono/node-server` 1.19.17 → 2.1.6. Both come in through `@modelcontextprotocol/sdk`, whose declared range for `@hono/node-server` (`^1.19.9 || ^2.0.5`) includes 2.x, so the 1.19.17 override is removed. This clears the remaining moderate advisories in the SDK's HTTP transport (which this stdio server never loads anyway). `npm audit` reports 0 vulnerabilities, with and without `--omit=dev`.

## Earlier versions

See the [GitHub releases](https://github.com/Eyalm321/zernio-mcp/releases).
