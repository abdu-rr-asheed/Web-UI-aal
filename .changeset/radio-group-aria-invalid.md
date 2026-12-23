---
'@aal/components': major
---

`aal-radio-group` now exposes `aria-invalid="true"` on its `<fieldset>` once
the group is touched and an error is set.

**This is a breaking change under ADR-0010.** The rendered accessibility tree
gains an attribute it did not have, so a consumer asserting on the group's ARIA
will see a new value. PRD §9.3 required it; it was never implemented. Until now
the error text rendered and `aria-describedby` pointed at it, so the group
looked correct while nothing exposed it as invalid.

The attribute sits on the group, not on each radio: a radio group is one
control with several values, and marking every option invalid would have a
screen reader announce "invalid" once per radio as the user arrows through
them. It is gated on `touched` for the same reason the text field's is — a
fresh form should not announce "invalid" on a group the user has not reached.
