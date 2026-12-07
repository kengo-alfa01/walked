# RIGHTS-RECOVERY-20261207-v1: Pages cutover proposal

**No publication authority in this candidate.** MGMT-RIGHTS-FINAL-AUDIT-20261207-v1 allows isolated route preparation only.

- Fixed content: `8bc8578dc5c9666be73337f60db9d2237002aa1a`
- Current main: `16846973d8c40b4ac219fec1837a2c68472c967d`
- 99-file lock SHA256: `45278ff7d492c630f9e5513b1a4f50e2515da0cd5c1da91cf416722a49c87a6d` (29,746,249 bytes)
- Origin: https://kengo-alfa01.github.io/walked/ (verify live Pages metadata)
- GitHub Free / public repository / standard hosted runner; no Pro, no new host or domain.
- Only `.pages-release-stage/` may become a Pages artifact. Never publish repository root, old G4 local-only stage, proof, docs, tests, scripts, or old JSON. Artifact packer and live HTTP check fail closed.
- Preflight branch is not a publication source. Preflight uploads only metadata, and changes no Pages settings. The production workflow has only workflow_dispatch, owner/main checks, and no issued grant.

## G5 / G6 cutover (not authorized by this file)

1. Management confirms the fixed content, deployment-route commit, lock SHA, new QA, old residual risk, user's explicit G5 approval, and unique one-time execution grant. Verify current 17 approvals, current main SHA, no other release, exact route tree and retained paths. Export game backup before the cutover (visits, cards, titles, home base). Do not reset localStorage.
2. Owner opens Settings > Pages, Build and deployment > Source = GitHub Actions **before** changing main, to prevent legacy root publication. Read back build_type=workflow and same URL. Do not change repository visibility, domain, or billing. Connector lacks direct Pages settings and workflow dispatch actions; owner UI/authorized separate execution is needed. Do not guess successful settings changes.
3. Only after step 2 and explicit one-time execution grant, non-force FF main from the exact baseline to the exact management-approved route commit. No other lot. Read back SHA; workflow_dispatch file must be on default branch. No automatic production deployment.
4. Owner creates repository Actions variable `RIGHTS_PAGES_GRANT_JSON` (not a credential, no grant created here) from the actual management-issued grant, containing exact `grant_id` (RIGHTS-G5-... unique), `decision` = G5_PUBLICATION_APPROVED, `baseline_main`, `content_commit`, `deployment_commit`, `allowlist_sha256`, `origin`, `repository`, and ISO UTC `expires_at` within 24 hours. Owner manually dispatches Rights Pages release (G5 grant only) on main with matching grant_id. No automatic retry. The gate compares current main, Pages source, actor, grant expiry, repository, history of dispatches and run attempt. Concurrent dispatches are serialized; any prior matching grant is consumed even if failed. Remove the variable after use; management records consumed run ID. A future run requires a fresh separately approved grant. Repository owner can change settings/workflows; this is a procedural and technical guard, not an independent cryptographic approval service.
5. Package job checks all 99 hashes, 21 old paths absent and no extras; upload-pages-artifact only for that stage; deployment requires pages:write and id-token:write in github-pages environment. Read deployed URL, verify exact 99 GET bytes, 21 old HEAD=404/410, 4 extra probes, root entry. G6 also needs PC/iPhone-equivalent live UI, storage and award QA and actual release ledger. Check source/approval/rights/QA and consume grant. G7 management independently confirms before normal release resumes.

## Failure / recovery
- Before source change: preserve current baseline and candidate. If Settings change fails or origin differs, stop; no main FF.
- Source changed but publication not confirmed: do not re-enable legacy root or restore old coordinates. Same URL may temporarily be unavailable or still serve previous deployment; uninterrupted service is not guaranteed. Preserve user backup, check deployment and actual URL, stop all additional operations, report precise state for management decision. Do not force-push or auto-rollback. If necessary, owner/management separately approve an unpublish or safe correction/re-deploy of the same rights-compliant allowlist under a fresh grant. Never restore the old unsafe root.
- After deploy but live SHA/404/functional QA fails: stop normal publication and report; no automatic retry. Keep fixed content/backup and use a separately approved rights-compliant corrective release or owner-controlled unpublish. Historical Git refs/caches may remain public; Pages exclusion does not remove those.
- Postflight verify known extra paths by HEAD; exhaustive no-extra proof is the exact archive/manifest, not a claim to enumerate remote server internals. External tiles and actual devices require real deployment QA.
- Future normal releases must have a newly audited allowlist and approved workflow/grant; this release cannot be reused for other content.

Official references: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site ; https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages ; https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow ; https://docs.github.com/en/actions/concepts/billing-and-usage .
