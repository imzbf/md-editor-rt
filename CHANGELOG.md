<!-- next-release -->

## 7.2.1 (2026-12-31)

### Fixed Bugs

- validate timeline and tree arrays before rendering ([commit 884d5cf](https://github.com/imzbf/md-editor-rt/commit/884d5cf151b1908d34e08504f99b778c73c766ea))
  - Reject non-array timeline frames and tree node lists before chart
  - initialization. Cover both editor and standalone preview rendering.
  - Refs GHSA-m435-3g3x-79j5

- skip image URL conversion for empty clipboard text ([commit b456731](https://github.com/imzbf/md-editor-rt/commit/b456731d81b6240dc9b1cae5a39bc533d3738a1e))

- reuse validated preview anchors for scroll sync ([commit 094ea16](https://github.com/imzbf/md-editor-rt/commit/094ea160f7e4f8b8048ace22a635d58b0a7a6214))

- skip hidden and unavailable headings ([commit eda30b1](https://github.com/imzbf/md-editor-rt/commit/eda30b15ca02224b071287560d63778c8b393de7))

- support image zoom in detached and shadow roots ([commit 45d9b34](https://github.com/imzbf/md-editor-rt/commit/45d9b3439ac11eed439aeafc4d548273071f3fac))

- discard stale and unchanged Prettier results ([commit cb36cc8](https://github.com/imzbf/md-editor-rt/commit/cb36cc8055ec7fcbd2fafa2b516938d6905c7a56))

- coordinate native fullscreen requests across editors ([commit e7e4fe2](https://github.com/imzbf/md-editor-rt/commit/e7e4fe2e742c3e5d743b59efeb52a1ab404ea2f2))

- preserve fullscreen, preview and editor command state ([commit 05e3f45](https://github.com/imzbf/md-editor-rt/commit/05e3f45802411df8d62cd15fc5df028a895fa626))
  - Synchronize scroll lock ownership, native fullscreen lifecycle and preview-only restoration. Preserve zero selection endpoints and route missing Prettier errors to the initiating editor.

- preserve edits across input, paste and preview updates ([commit b764f41](https://github.com/imzbf/md-editor-rt/commit/b764f41ffac21b47db539cc3b40001a53c2af1c8))
  - Keep controlled values, composition limits and save snapshots in sync.
  - Track pending image inserts and task positions across document changes.
  - Fix heading navigation, synchronized scrolling and image zoom recovery.

- preserve image pastes and correct Mermaid and KaTeX parsing ([commit 71b3a77](https://github.com/imzbf/md-editor-rt/commit/71b3a772a4e1aa0e0659b0f302ed191d45abc738))
  - Track the original paste selection and fall back to the clipboard text
  - when URL conversion fails. Ignore code examples and stale paste results.
  - Check nested diagram fences and respect escaped math delimiters.

- respect selection boundaries and maxLength when formatting lines ([commit a9ad34e](https://github.com/imzbf/md-editor-rt/commit/a9ad34eca0e8f99f11d02044bd437433cc2cb0c6))
  - Refs imzbf/md-editor-v3#1040

### Others

- chore(release): 7.2.1 ([commit 768e7c3](https://github.com/imzbf/md-editor-rt/commit/768e7c38a2ca798847ff5a13435a75a22da66c8e))

- test(editor): cover fullscreen, preview and formatting regressions ([commit 62b4349](https://github.com/imzbf/md-editor-rt/commit/62b43491ca23fe03a358fa7303235840f7f83a67))

- style(editor): clean up import order and lint warnings ([commit de00e19](https://github.com/imzbf/md-editor-rt/commit/de00e1947ad45d3b7c4eae28d91a8d28cd7c8035))

- docs(readme): acknowledge OpenAI and JetBrains support ([commit 5cc7c07](https://github.com/imzbf/md-editor-rt/commit/5cc7c07b21a6d7645acd29d36b77ac872ecec65a))

**Full Changelog**: [v7.2.0...v7.2.1](https://github.com/imzbf/md-editor-rt/compare/v7.2.0...v7.2.1)

---

## 7.2.0 (2026-12-19)

### Fixed Bugs

- make iframe embeds opt-in for XSSPlugin ([commit dc6371a](https://github.com/imzbf/md-editor-rt/commit/dc6371afb504163ec1583c641e2bdea06a02cda4))
  - The built-in allowlist permitted unsandboxed frames from arbitrary
  - origins. Remove the iframe entry and allow `md.use(XSSPlugin)`
  - without an options object.
  - **BREAKING CHANGE: With `html: true`, the default XSSPlugin configuration**
  - now displays raw `<iframe>` tags as text. The default `html: false`
  - setting and custom `xss` callbacks are unaffected.
  - When upgrading from 7.1.2, replace embeds with Markdown links or list
  - all required attributes in `extendedWhiteList.iframe`. Existing entries
  - no longer inherit attributes such as `src`, `width`, and `height`.
  - To keep embeds, the host application must restrict `src` to trusted
  - origins, enforce a restrictive `sandbox`, and limit the permissions
  - granted by `allow`.

- harden ECharts rendering and extension loading ([commit 902e437](https://github.com/imzbf/md-editor-rt/commit/902e437e8259cccc8697d6393ce7528e309d49b6))
  - Validate DataView button colors and reject regex conditions in dataset filters.
  - Prefer configured Prettier and Cropper instances and only remove resources
  - managed by the editor. Split admonition types and titles on whitespace.
  - Refs GHSA-vhm6-ppgr-wg8f

### Others

- docs(props): align JSDoc defaults and examples with editor behavior ([commit 58ef50e](https://github.com/imzbf/md-editor-rt/commit/58ef50e0ed67cd5ead01ffd9b51986a57a49e531))
  - Document how id takes precedence over the deprecated editorId and
  - when the editor generates an ID. Clarify that Prettier is enabled
  - by default and show a percentage example for inputBoxWidth.

**Full Changelog**: [v7.1.2...v7.2.0](https://github.com/imzbf/md-editor-rt/compare/v7.1.2...v7.2.0)

---

## 7.1.2 (2026-11-27)

### Fixed Bugs

- take heading level from the tag for setext headings ([commit 201f1aa](https://github.com/imzbf/md-editor-rt/commit/201f1aa246f5d1ea2a8e47068d8c5508c77e4f86))

### Others

- chore(release): 7.1.2 ([commit d9b8541](https://github.com/imzbf/md-editor-rt/commit/d9b8541f38bbbe3273689f207f903a2d2e006a17))

**Full Changelog**: [v7.1.1...v7.1.2](https://github.com/imzbf/md-editor-rt/compare/v7.1.1...v7.1.2)

---

## 7.1.1 (2026-11-19)

### Fixed Bugs

- skip auto detection for unknown code languages ([commit 31da5d4](https://github.com/imzbf/md-editor-rt/commit/31da5d4c881d886a5d8880ecdd11b67dc93cf27d)) [#254](https://github.com/imzbf/md-editor-rt/issues/254)

- restore keyboard navigation and focus management ([commit 382bc3e](https://github.com/imzbf/md-editor-rt/commit/382bc3ef65f52b5f539d14f5052d4a15c1e90b90)) [#253](https://github.com/imzbf/md-editor-rt/issues/253)

- toggle tasks with all list markers ([commit ea50da9](https://github.com/imzbf/md-editor-rt/commit/ea50da962152f291581b3cfe1a4ef3e2e6512025))
  - Preserve list markers, numbering and indentation when toggling tasks.
  - Limit click handling to checkboxes to preserve body link behavior
  - and avoid duplicate updates through nested lists.
  - Refs imzbf/md-editor-v3#1036

### Others

- chore(integrations): refresh downstream skills and examples ([commit 986d81e](https://github.com/imzbf/md-editor-rt/commit/986d81eda7f43e51c2de216c22d23de353c62dc5))
  - Rename example to examples and update documentation links.
  - Refresh downstream API guidance and runnable integration examples.
  - Remove obsolete scaffolding and ignore local build and environment files.

**Full Changelog**: [v7.1.0...v7.1.1](https://github.com/imzbf/md-editor-rt/compare/v7.1.0...v7.1.1)

---

## 7.1.0 (2026-09-28)

### Fixed Bugs

- type custom preview footer entries ([commit 87f3e6c](https://github.com/imzbf/md-editor-rt/commit/87f3e6ce4c256053f5879d6911df55e0cf0bfef6))

- inherit defaults for partial language packs ([commit 793160b](https://github.com/imzbf/md-editor-rt/commit/793160b6c076135a5483ab3cb82c980cf1a2e420))
  - Merge language overrides into a cloned English default, matching Vue
  - behavior without mutating shared text.

- use the latest code formatting callback ([commit eaeb07c](https://github.com/imzbf/md-editor-rt/commit/eaeb07cec1a8b1ee9a4da96427811f09e55a0117))
  - Read formatCopiedText through a ref so reused copy buttons follow
  - callback changes without rescanning the preview.

- preserve inline tokens in checkbox labels ([commit 24b963f](https://github.com/imzbf/md-editor-rt/commit/24b963ff41a477e3bdb9bd06ab3e06db90f759e4))
  - Wrap existing inline tokens with structured labels to preserve
  - formatting and HTML escaping.

- preserve safe defaults in custom configuration ([commit a81694b](https://github.com/imzbf/md-editor-rt/commit/a81694bc94e3658dbd088892708c20f03fe2f121))
  - Merge custom options over rendering defaults while keeping trust
  - disabled unless explicitly overridden.

- isolate rendering state and enforce safe defaults ([commit 1f71477](https://github.com/imzbf/md-editor-rt/commit/1f714771a66414bc8a43b0feacc4703c75d057cd))
  - Keep strict defaults, serialize library initialization and rendering,
  - and cache sanitized SVGs per preview and code block.
  - Reject outdated async results after content or policy changes and
  - rebind interactions when cached SVGs create new DOM.

- sanitize chart options before rendering ([commit 9faa3d1](https://github.com/imzbf/md-editor-rt/commit/9faa3d1c401a97560adbde27354f697464394d3a))
  - Use rich-text tooltips, escape inherited DataView labels and restrict
  - links across base, timeline and media options. Keep parsing and
  - sanitization independently configurable.
  - Restore source text after render failures and recognize closed
  - backtick, tilde and nested fences.

**Full Changelog**: [v7.0.0...v7.1.0](https://github.com/imzbf/md-editor-rt/compare/v7.0.0...v7.1.0)

---

## 7.0.0 (2026-09-16)

### Features

- support code block line highlighting ([commit 9df7e63](https://github.com/imzbf/md-editor-rt/commit/9df7e632a1f1a4855319ebc32b1db707cff5f443))
  - Parse fence metadata for line highlighting, support custom highlighters, and enable code line numbers by default.

- replace `.md-editor-dark` with `.md-editor[data-theme="dark"]` for theme toggling ([commit ac44460](https://github.com/imzbf/md-editor-rt/commit/ac444600c7a896cb147bb16dc6c1420693f87bf1))

### Fixed Bugs

- disable raw HTML parsing in markdown-it ([commit 6c815cb](https://github.com/imzbf/md-editor-rt/commit/6c815cb1e427038a9f33ecb460956e60f726aada))

- correct exposed callbacks and update CDN extensions ([commit 00fa33a](https://github.com/imzbf/md-editor-rt/commit/00fa33a67ce45bffdc6298d768a6c13f5503ab89))

- replace dynamic option evaluation with JSON5 ([commit 8e9c201](https://github.com/imzbf/md-editor-rt/commit/8e9c201897e964c83e2a53f58109d85082008f62))
  - Parse ECharts code blocks as data and require a top-level object.

- keep code line numbers aligned after wrapping ([commit a6b4cab](https://github.com/imzbf/md-editor-rt/commit/a6b4cabd31fe44e0834955caddf3ad23fa9cf3de))

### Others

- chore(deps): upgrade @vavt/markdown-theme ([commit 4a27763](https://github.com/imzbf/md-editor-rt/commit/4a2776301520893fe68318f8578a205b0d9891d8))

- ci(release): merge npm publish channels into one trusted workflow ([commit 529604a](https://github.com/imzbf/md-editor-rt/commit/529604a413d7743339117bff718addaab752c455))
  - npm trusted publishing allows a single trusted workflow per package, so
  - beta and latest can no longer live in separate files. Combine them into
  - publish.yml and pick the npm dist-tag from the trigger: a v\* tag
  - publishes latest, a push to beta publishes with --tag beta.
  - Authentication moves from the long-lived NPM_TOKEN secret to OIDC via
  - id-token: write. Node 26 ships npm 11.19.0, above the 11.5.1 minimum for
  - the token exchange.
  - Extract the release-notes and issue-notification logic into
  - .github/scripts/ so the workflow file stays focused on orchestration.
  - Both scripts walk the commit history between tags, so checkout keeps
  - fetch-depth: 0 -- a shallow clone resolves no previous tag and silently
  - produces an empty release entry.
  - Serialize runs with a concurrency group since publishing and the
  - CHANGELOG write-back both mutate remote state.
  - Note: the trusted publisher entry on npm must be repointed from
  - latest.yml to publish.yml, otherwise publishing fails with E404.

**Full Changelog**: [v6.5.6...v7.0.0](https://github.com/imzbf/md-editor-rt/compare/v6.5.6...v7.0.0)

---

## 6.5.6 (2026-08-05)

### Fixed Bugs

- preserve structured tokens for rich content ([commit e39fc5c](https://github.com/imzbf/md-editor-rt/commit/e39fc5cb582c5d315f4165ad52bcbdadf6a44a21))

### Others

- ci(release): use changelog entry as release notes ([commit e0cdde0](https://github.com/imzbf/md-editor-rt/commit/e0cdde0773791efffda37620f87cbc505a805e2a))

**Full Changelog**: [v6.5.5...v6.5.6](https://github.com/imzbf/md-editor-rt/compare/v6.5.5...v6.5.6)

---

## 6.5.5 (2026-07-30)

### Fixed Bugs

- guard DOM work after unmount ([commit 5a14eb4](https://github.com/imzbf/md-editor-rt/commit/5a14eb41f69ee6aa9d735adb20aca32ec6af49c3))

- clean up temporary render container ([commit 24a9c2c](https://github.com/imzbf/md-editor-rt/commit/24a9c2c54d1e7f244edbe5f1d36d5ad088943831))
  - Always remove the off-screen container after rendering, including unclosed and failed render paths.

- preserve selection and copy in read-only mode ([commit 271c00e](https://github.com/imzbf/md-editor-rt/commit/271c00e08a870786b4f3debb0500b27e970b9ec3))
  - Separate read-only behavior from disabled state and block user-triggered mutations while keeping programmatic updates available.

**Full Changelog**: [v6.5.4...v6.5.5](https://github.com/imzbf/md-editor-rt/compare/v6.5.4...v6.5.5)

---

## 6.5.4 (2026-07-17)

### Fixed Bugs

- escape code fence metadata in preview output ([commit dd14fa2](https://github.com/imzbf/md-editor-rt/commit/dd14fa2b0e2bf27db268a51259160fff8da8c69b))

- fix misalignment when syncing editor to preview at the top ([commit 41279bc](https://github.com/imzbf/md-editor-rt/commit/41279bc39984798472b7c9b48f024e1d978644b3))
  - ### 描述
  - - 修复 `pEleHandler` 中 `startTop === 0` 且无显式初始块时的隐式高度计算，避免开头留白时映射错误。
  - - 修改 `getLineNumber` 倒序遍历逻辑
  - - 移除冗余的越界条件判断
  - ### 问题
  - 编辑区开头有空白时滑动，预览区会直接跳到文档中段
  - ### 解决
  - - 如果“文档中只存在一个模块”，实际应该被触底逻辑覆盖
  - - `startEle === endEle`条件在`buildMap`隐式填充0、且无多余DOM才会进入，对应预览区域无实际dom，直接置零
  - (cherry picked from commit 389f926b18030ef1c80c900472d44ed6957dbcb7)

- fix misalignment when syncing preview to editor at the top ([commit c721ed7](https://github.com/imzbf/md-editor-rt/commit/c721ed798873612071e66f7812a3efb22b3d3b9d))
  - ### Description
  - Fixed a bug where the editor and preview areas failed to align at the top when scrolling the preview area.
  - ### Cause
  - In `cEleHandler` (preview-to-editor), when `realEleStart` matches the first child, `scale` is calculated from absolute `0`, but `firstLineScrollTop` was not reset to `0`. This caused the old/cached `firstLineScrollTop` value to be added, preventing the editor from scrolling back to the absolute top.
  - ### Solution
  - Explicitly set `firstLineScrollTop = 0` inside the `else if` branch for the top element area to ensure a proper 0-based scale mapping.
  - (cherry picked from commit d3ebcfe19dbbd7e9dd385ac143a331879f321fce)

**Full Changelog**: [v6.5.3...v6.5.4](https://github.com/imzbf/md-editor-rt/compare/v6.5.3...v6.5.4)

---

## 6.5.3 (2026-06-23)

### Fixed Bugs

- align shared preview runtime logic ([commit 70159e4](https://github.com/imzbf/md-editor-rt/commit/70159e43918f20c474a67ee1d8c10b4dfd94193a))
  - Move @vavt/markdown-theme into production dependencies and keep preview icon sizing aligned with the Vue package.
  - Match the shared editor behavior for CodeMirror extension order, task-list token attrs, and scroll margin handling.

**Full Changelog**: [v6.5.2...v6.5.3](https://github.com/imzbf/md-editor-rt/compare/v6.5.2...v6.5.3)

---

## 6.5.2 (2026-06-22)

### Refactors

- replace Less with Sass and optimize project build scripts ([commit 1b6f4cc](https://github.com/imzbf/md-editor-rt/commit/1b6f4ccbc3412aff1850eca3d2aa9bc26987ca28))

### Fixed Bugs

- handle content before first preview anchor ([commit abba880](https://github.com/imzbf/md-editor-rt/commit/abba88072957bf4ef7601fb9b67b949c30b9e57f))

**Full Changelog**: [v6.5.1...v6.5.2](https://github.com/imzbf/md-editor-rt/compare/v6.5.1...v6.5.2)

---

## 6.5.1 (2026-05-22)

### Refactors

- upgrade lucide-react ([commit afa50fc](https://github.com/imzbf/md-editor-rt/commit/afa50fc4f52c9b8a574354290369ed936b38911e))

- replace axios with native fetch for image upload Extract a shared `uploadImage` helper that uses the Fetch API with proper HTTP status and response-code validation, and remove the `axios` dev dependency. ([commit c615e49](https://github.com/imzbf/md-editor-rt/commit/c615e494d07f0ae5e9bb440ad7b637f57af24a95))

### Others

- build(scripts): replace tsx with native Node TypeScript support ([commit c3cc143](https://github.com/imzbf/md-editor-rt/commit/c3cc14332702b176e93a080deea72f3fdc12e202))
  - Remove the `tsx` dev dependency and switch npm scripts to use `node` directly, leveraging Node's
  - built-in TypeScript stripping. Update imports to use `.ts` extensions and type-only imports where
  - appropriate, and add the required tsconfig flags (`allowImportingTsExtensions`,
  - `emitDeclarationOnly`).

- docs(skill): update echarts parser guidance ([commit 73953d4](https://github.com/imzbf/md-editor-rt/commit/73953d46efa23455ea2795631b8ef7472f960d08))

**Full Changelog**: [v6.5.0...v6.5.1](https://github.com/imzbf/md-editor-rt/compare/v6.5.0...v6.5.1)

---

## 6.5.0 (2026-04-28)

### Features

- allow custom option parser ([commit a1a1ec8](https://github.com/imzbf/md-editor-rt/commit/a1a1ec8b77b851c2b7a5f602d03af516215abe7d))

### Others

- docs(skill): add downstream usage skill for react consumers ([commit 30b6db6](https://github.com/imzbf/md-editor-rt/commit/30b6db63a19aa17ec258127b16853660a3f63bfc))

**Full Changelog**: [v6.4.2...v6.5.0](https://github.com/imzbf/md-editor-rt/compare/v6.4.2...v6.5.0)

---

## 6.4.2 (2026-04-06)

### Fixed Bugs

- remove lru-cache runtime dependency ([commit 1f4f52d](https://github.com/imzbf/md-editor-rt/commit/1f4f52d37c7ccb6152c468f4d0eae78b67b9ed3e))
  - Replace the mermaid cache implementation with an internal TTL/LRU cache and stop externalizing lru-cache in library builds.

**Full Changelog**: [v6.4.1...v6.4.2](https://github.com/imzbf/md-editor-rt/compare/v6.4.1...v6.4.2)

---

## 6.4.1 (2026-03-21)

### Fixed Bugs

- bump @vavt/util to address prototype pollution ([commit 863662c](https://github.com/imzbf/md-editor-rt/commit/863662c6b013857676ffb276cef7dea527e80675))

**Full Changelog**: [v6.4.0...v6.4.1](https://github.com/imzbf/md-editor-rt/compare/v6.4.0...v6.4.1)

---

## 6.4.0 (2026-03-05)

### Features

- use white mermaid theme in light mode ([commit 7412331](https://github.com/imzbf/md-editor-rt/commit/74123316f07f51b87e5b3552d84d4f653e65dc6e))

### Fixed Bugs

- bump @vavt/markdown-theme to fix mermaid overflow ([commit e5f3277](https://github.com/imzbf/md-editor-rt/commit/e5f327751264be5ae4b75a9f7537913a9982e118))
  - Fixes preview clipping where mermaid blocks with many lines overflow on the last line due to p line-height behavior.

### Others

- docs(readme): clarify commit message should include solved problem ([commit 889bb45](https://github.com/imzbf/md-editor-rt/commit/889bb456711592f95e932ca39e60dd386a7e1162))

**Full Changelog**: [v6.3.2...v6.4.0](https://github.com/imzbf/md-editor-rt/compare/v6.3.2...v6.4.0)

---

## 6.3.2 (2026-03-04)

### Refactors

- replace dts pipeline with rollup-plugin-dts ([commit 467bb1f](https://github.com/imzbf/md-editor-rt/commit/467bb1f937c7efdec6838152830a44e8afc65b28))

### Others

- chore(deps): upgrade highlightjs/prettier/mermaid/katex and refresh sri ([commit e4b7bb5](https://github.com/imzbf/md-editor-rt/commit/e4b7bb5c7cac610fbaf2196b744c90270a19e793))

- docs(readme): add release-aligned commit convention ([commit 8b18232](https://github.com/imzbf/md-editor-rt/commit/8b18232521617d7bf9a03fe35dd1ab8804238c53))

- chore(deps): migrate package management from yarn to npm ([commit bcc8597](https://github.com/imzbf/md-editor-rt/commit/bcc859766476316b56540547d3e8fff20c1d65f8))

- ci(github): automate issue triage and release workflows ([commit bcaf1cd](https://github.com/imzbf/md-editor-rt/commit/bcaf1cd115f36519a91027c04fab035ad3e30a9e))

**Full Changelog**: [v6.3.1...v6.3.2](https://github.com/imzbf/md-editor-rt/compare/v6.3.1...v6.3.2)

---
