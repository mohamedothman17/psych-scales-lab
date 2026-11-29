# The assistant ("مُحكَم")

A chat page at `#assistant` and a panel other pages can open. It has two layers:

1. **Offline brain** (default, no key, nothing sent): intent detection and slot filling over a tool registry, plus BM25
   retrieval over a hand-written knowledge base (`data/assistant-kb.js`, 116 entries).
2. **Model mode**: the same tools driven by a language model, reached through one endpoint (`worker/`) or with a
   user's own key. The agent loop runs in the browser; every state-changing tool call is shown and confirmed first.

## Files

| File | Role |
|---|---|
| `mod-assistant.js`, `mod-assistant.css` | Interface: page, panel, settings, privacy screen |
| `data/assistant-core.js` | Arabic matching, retrieval, statistics, tool registry, offline brain, model client |
| `data/assistant-kb.js` | Knowledge base and crisis text |
| `data/assistant-prompt.js` | Model instructions and the second-pass check instructions (copy of the server's) |
| `data/assistant-config.js` | One line: the server address for all visitors (empty = offline only) |
| `data/assistant-check.js` | Cross-check rules: known wrong claims and agreement words per knowledge-base entry |
| `../worker/` | Cloudflare Worker, its tests and an Arabic deployment guide |

## Provider order, privacy and accuracy (server 2.0.0)

- The server tries `PROVIDER_ORDER` (default `gemini,workers-ai`) and, inside each provider, an ordered model list
  (`WORKERS_AI_MODELS` default Gemma 4 26B, Qwen 3.8 27B, Llama 3.3 70B; `OPENROUTER_MODELS`). Each attempt has a
  first-content, silence and total timer; a provider that fails hands over to the next (a half answer is withdrawn
  with a `reset` event). The page stops by itself after 15 s without any byte (the server sends keep-alives) and
  answers offline with a clear message. The order is provisional until each model is measured with `/v1/eval`.
- Requests with case, child, student or project data go only to `PRIVATE_PROVIDERS` (default Workers AI, Claude).
  Gemini's free tier and OpenRouter's `:free` endpoints may keep or use prompts, so they only see general questions.
  Details and sources: `worker/README.md` and the provider research notes kept outside the repository.
- Accuracy: for factual and statistical questions the page sends the matching knowledge-base entry (`ground`) with
  the question, then cross-checks the answer with `data/assistant-check.js`: a known wrong claim is replaced by the
  knowledge-base answer with the reason; agreement shows «مستند إلى قاعدة المعرفة»; neither shows «مش متأكد» with the
  knowledge-base answer one tap away. The optional second review goes to a different provider and sees the same
  entry. Computed numbers that did not come from a tool are flagged.
- The golden evaluation set (179 items with verified answers and sources) is `worker/eval/golden.json`.

## Tools

`get_state`, `create_project`*, `set_project_field`*, `add_variable`*, `recommend_test`, `sample_size`, `open_section`,
`search_theories`, `search_kb`, `add_reading`*, `draft_abc`*, `draft_5ps`* (* = changes stored data, needs a tap).
Each has a name, an Arabic description, a JSON schema, a `preview` for the confirmation card and a `run` handler.
Arguments are validated against the schema before anything runs, in both modes.

## Safety rules enforced in code (not only in the prompt)

- Crisis wording is detected on the device and on the server; the reply is fixed text with the helplines and the
  message is not sent to a model.
- Registered children's and guardians' names are replaced with codes before sending and restored on screen; the server
  strips name-like fields, emails and phone numbers again.
- Model answers pass a local reference check (DOI and author-year patterns) and, when enabled, a second-pass review by
  a separate prompt before display.
- A privacy screen must be accepted before the first model request. Offline mode needs none.

## Hooks for hub.js / index.html

- Launcher on every page: `loadMod('assistant', function () { window.HubAssistant.open({ context: { project: id, label: 'page name' } }); })`.
- `#assistant/ask/<url-encoded text>` opens the page and asks the question.
- `window.HubAuth.idToken()` (if it exists) is used as the Firebase ID token.
- Model mode needs the server's host added to `connect-src` in `index.html` (see `worker/README.md`).
