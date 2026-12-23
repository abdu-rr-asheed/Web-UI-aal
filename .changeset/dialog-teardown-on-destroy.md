---
'@aal/primitives': major
---

A dialog destroyed while still open now releases everything it took from the
document: the scroll lock, `inert` on background content, and its layer on the
shared dismiss stack.

Before this, a route change — or an `@if` above the dialog flipping false —
destroyed the component without any close running, leaving `<body>` with
`overflow: hidden`, the background still `inert`, and a stale layer holding
document-level `keydown` and `pointerdown` listeners. The user lands on a new
page they cannot scroll or interact with, and nothing on screen explains why.

**Marked major under ADR-0010** because `inert` on background content is a
rendered attribute that changes the accessibility tree, and ADR-0010 applies
"regardless of whether it fixes a defect". Judging it a patch because the old
behaviour was a bug is precisely the reasoning that ADR forbids.

Teardown deliberately does not invoke the close callback. That callback sets a
`model` and emits an `output` on a component already being destroyed, which is
what produced the flood of NG0953 "Unexpected emit for destroyed OutputRef"
warnings. Destruction is not a close — nobody is left to hear about it.

Found through cross-spec contamination in CI rather than through the dialog's
own tests: sixteen leaked scroll locks had compounded into
`padding-inline-end: 16384px` on a shared jsdom `<body>` and failed two
unrelated tooltip and harness tests on Ubuntu.
