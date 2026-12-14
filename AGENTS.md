<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Test timers and lockdown listeners must call the latest submission callback through a ref; long-lived listeners otherwise submit the initial empty answers.
- Keep failed test answers in the finished-test screen with an explicit retry, and read back attempts after a failed response before retrying a possible committed write.
- Give each test submission a stable UUID across retries and scope server readback by that UUID and verified owner; this prevents duplicate writes after a lost response.
- Show saved test scores before optional progress writes finish, and share answer-length limits between inputs and validation so accepted typing does not fail submission.
- Derive test ownership from a server-validated Auth user; scoring remains server-only and student writes to scored attempts remain denied.
- Scope meaning and progress reads/writes by CURRENT_LEVEL and include word_level in upsert keys; word IDs repeat between lists, so old work must not overwrite new work.
- Keep an exact archived vocabulary list for teacher comparisons and derive historical test levels from their stored word names; old attempts must not block a new level's test.
- Resolve saved sentence vocabulary by original word name across current and archived lists, so reused IDs never relabel historical work.
- Keep meaning drafts as per-word overrides of saved values, not effect-synchronised copies, so loading and saving one word cannot erase other drafts.
