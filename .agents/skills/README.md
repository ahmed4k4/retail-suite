# Agent skills setup

The requested upstream repositories could not be downloaded in the build environment (DNS/network unavailable). Use `pnpm skills:install` from a network-enabled developer machine. The script installs the requested repositories using the Skills CLI. Inspect each upstream SKILL.md and license before using or redistributing bundled materials.

Design and engineering guidance applied in this project: distinctive brief-led design; tokenized visual system; responsive RTL/LTR; accessibility and reduced motion; spec → plan → build → verify; unit/integration/E2E gates; code review; local-first data correctness; explicit non-claims for unconfigured integrations.

## Requested upstream projects

- Anthropic frontend-design: `npx skills add https://github.com/anthropics/skills --skill frontend-design`
- UI UX Pro Max: `npx skills add https://github.com/nextlevelbuilder/ui-ux-pro-max-skill`
- Addy Osmani engineering skills: `npx skills add https://github.com/addyosmani/agent-skills`
- LLM Council: Claude Code skill, install via `npx skills add https://github.com/aiwithremy/claude-skills-llm-council` where the CLI supports the repository.
- Headroom is primarily a local LLM-context compression toolkit, not just a design skill. Its published quickstart uses `pip install headroom-ai` (Python) or `npm install headroom-ai` (Node) and can be run in offline mode. Evaluate and install separately if you actually run an agent workload that benefits from prompt compression.

The installer script attempts the first four skill repositories. Headroom is intentionally not force-installed as an agent skill because its own repository documents a runtime SDK/tool rather than a plain skill-only pack.
