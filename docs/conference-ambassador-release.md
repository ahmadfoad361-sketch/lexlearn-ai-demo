# Conference ambassador release checklist (2026-12-01)

This release preserves the existing 3 visitor cards, images, modal transitions, deck, pilot, lead form and demo. Each section has one bilingual panel; the modal's new link jumps to its panel. Quick answers are static and have no API cost.

## Staging
- Apply docs/conference-ambassador-quota.sql only to staging, then deploy supabase/functions/lexlearn-conference-ambassador/index.ts with verify_jwt=false (the function independently verifies Turnstile and reserves quotas).
- A staging-only HTML preview must include `<meta name="lexlearn-ambassador-endpoint" content="staging">` and be hosted on an allowed HTTPS origin configured in staging Turnstile and LEX_ALLOWED_ORIGINS. Production HTML must NOT include this meta.
- Test three modal links, the original student demo, Arabic/English, dark/light, mobile and iPad microphone permission; dictation and speech playback depend on native browser support. Keyboard dictation remains an alternative. No raw audio sent to OpenAI by this feature.
- Verify actual API answer, context follow-up, refusal of secret/price/ownership and hallucinated pilot results, bot rejection, failure fallback, contact form consent and role selection. Check browser console and network. Test only synthetic text. Confirm actual API key entitlement/model availability.
- Staging DB test completed: 6/hour per hashed IP, 12/day global, invalid bucket rejected, anon/authenticated cannot execute reserve function, anon cannot read quota table; transaction rolled back. Deployment of staging edge function v1 verified in Supabase. No real OpenAI reply or browser test verified yet.
## Production gate
- Back up and verify the production DB/site rollback procedure per existing release policy.
- Apply the additive quota migration to Production and deploy the isolated function. Confirm existing OPENAI_GRADING_API_KEY, TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY and server key present; no secret values in GitHub. Set LEX_AMBASSADOR_ENABLED=true only after tests pass. Default production is disabled.
- Production cap: 60 paid attempts/day (UTC) and 6/hour per IP bucket; 350 max output tokens, 900-character questions, four truncated history messages. No automatic retries, no student grading calls. Shared OpenAI project credit, separate request counter; provider-level credit exhaustion can still affect both. Adjust quota after real conference traffic tests; shared Wi-Fi can hit the per-IP cap.
- Production must use the same existing domain, no changes to student routes or tables. Rollback by setting LEX_AMBASSADOR_ENABLED=false and reverting conference changes.
- Public knowledge only; user role is interest context, not permission to read private data. Review public content before launch; update existing conference five-skill copy separately only after founder approval. 
