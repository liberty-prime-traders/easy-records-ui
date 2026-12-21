This is a three-tier system, with the following levels:
- Platform
- Organization
- Location

The api and components are split into these sections. some util and cross tier files can exist in other folders.

# Forms
I use signal forms for all forms. A good example is found at the location below:
@src/lib/components/organization-level/retail/product-group/product-group-form
Error message display can be generic via `<rts-error-summary/>` using the form or`regularErrorMessages`

## Form actions (new forms)
New forms use the form-actions directives in `@src/lib/components/reusable/form-actions`. Do not use `esr-forms-buttons` in new forms.
- The `<form>` carries `esrFormActions` with `[signalForm]`, `[processingStatus]`, `[fieldMap]` and `[failureMessages]`. The directive works on any element, so a `<div>` also works.
- Save and Reset are `<button pButton esrSaveAction>` and `<button pButton esrResetAction>`. They disable themselves from the form state and emit `(activated)`. Do not bind `[disabled]` on them.
- Place Save and Reset in a right-aligned row above the fields, for both add and edit.
- Delete is `<esr-delete-action label warning inProgressMessage (confirmed)>`. Render it only for saved records.
- `<esr-form-feedback/>` goes at the bottom of the form. It shows saving, success, validation and failure messages.
- Children must sit inside the element that carries `esrFormActions` in the template. Injection follows the template tree, not the DOM.
- Reference implementation: `@src/lib/components/organization-level/retail/products/product-form`.

# API
I have reusable setups for API calls. @src/lib/api/util has my reusable setup. Try not to override all the time.
The set-up is flexible and can be used for most cases.
If you need to do something different, talk to me about it. I want to keep the API calls consistent across the application,
but I am open to adjustments if there is a good reason for it.
The goal is to have a consistent and maintainable codebase, so any changes to the API setup should be made with that in mind.

# component templates
Use pipes instead of calling functions from the template. The only exception is when responding
to an event. For example, when a user clicks a button, you can call a function to handle that event.
But for displaying data or transforming it for the template, use pipes.

Use the `date` pipe bare (`{{ value | date }}`). `DATE_PIPE_DEFAULT_OPTIONS` in `app.config.ts` sets the format and the
organization's timezone for the whole app, so never pass a format such as `'mediumDate'` to it.

Enum dropdowns have a pipe ( `enumToDropdown`) that transforms the enum into a dropdown format. This keeps the template clean and separates concerns.

Multiline attributes should have a full closing tag. For example, choose between `<my-component [attr]="value" />`, and:
```html
<my-component [attr]="value"
              [attr2]="value2">
</my-component>
```

If its below 120 characters, you can use the self-closing tag. If its above 120 characters, use the full closing tag.

# Loading state
Show an in-flight request with `<rts-loading-container [loading]="...">` wrapped around the content it blocks.
Do not put `[loading]` on buttons.

# Grids
I prefer expanding a grid row for quick edits instead of navigating to a new page.
This allows for a more seamless user experience and keeps the user in context.
However, some forms are larger and may need a full page. I choose to hide the grid behind the form.
I use `@If` to conditionally show the grid or the form.
This way, I can easily switch between them without navigating away from the page.
Add forms will typically be on such a new page. An example can be found:
@src/lib/components/organization-level/retail/product-group/product-group-form

# Types
I use types to define the shape of data and to ensure type safety throughout the application.
I also use a lot of enums. Do not throw magic strings around. If you have a specific set of values, use an enum to define them.
If an enum exists, use it. This makes the code more maintainable and less error-prone.
The backend tends to break up data classes into response and create/update dtos. However, we keep
it simple on the frontend and just use one type for both. This is because the frontend often needs to handle both cases in the same component,
and having separate types can lead to unnecessary complexity.

# Wording
Our users run small businesses: a cashier, a shop owner, a stock clerk. Every label, hint, button, empty state and
error is written for them, in the words they use at the till, not the words we use in the code.
- Say what happened and what to do next. "This change has not taken effect yet, so you can still delete it" is good.
  "Only a default that has not started yet can be deleted" is not: it still talks in our terms.
- Tell a short story with real dates, not a rule. Say what the user did and when, where we are today, and what happens
  next: "On 3 March you scheduled Zero rated to become the default tax category from 10 March. Today is 5 March, so it
  takes effect in 5 days. If you delete this, Standard stays the default." Use the actual names and dates, and say how long is left ("in 5 days",
  "tomorrow") instead of leaving the user to count. The same applies to refusals: say what stands in the way and since
  when ("This change took effect on 10 March, so it can no longer be deleted.").
- Reuse the words already on the screen for the same thing ("default tax category", not "the tax category products start
  with"). Pick verbs that match the button: "Delete" removes, and "cancel" reads as closing the panel.
- Keep software words off the screen: ids, enum names and codes, table, row, record, entity, payload, null, sync.
  Show the product, tax, supplier or sale by name.
- Before a destructive action, say why it is offered and what happens afterwards.
- Short sentences, no blame, no "invalid". Tell them what is needed ("Choose a payable account"), not what they got wrong.
- Show enums through their labels (`prettifyEnum` or the label the server sends), never the raw value.

### Comments
- Gotchas only — never restate what the code already says.
- A comment describes the code as it now stands, never the change that produced it. It is read by
  someone who has no idea what the previous version looked like.
- Banned: what the code used to do, what the old approach was, how many call sites a migration
  touched, ticket/PR references, and words that date the comment (`now`, `previously`, `used to`,
  `no longer`, `recently`, `this change`). That narrative belongs in the commit message.
- Naming a rejected alternative is allowed only to stop someone reverting to it, and only stated
  as a durable property of that alternative — `@CreationTimestamp applies at INSERT, so the field
  is null after save()`, not `we switched off @CreationTimestamp because ~20 call sites needed
  saveAndFlush`.
- State a rationale once, at the most relevant spot. Don't repeat the same "why" at every call
  site; if it spans a package, it goes in that package's README instead.
- Don't defend against an edit the compiler or type system already prevents (a reordering blocked
  by a data dependency, an elvis on a non-nullable type).
- Test comments: name the invariant being guarded and what breaks if it regresses — not the bug
  or task that prompted writing the test.
- Prefer a name that carries the invariant over a comment that explains it. A bulk method that
  deliberately skips per-item validation because the caller already validated the whole batch
  should say so in its name — `bulkInsertValidatedList(insertDtos: List<UnitConversionInsertDto>)`,
  not `bulkInsert` with a `// validation already happened upstream` comment above it. The name
  travels with every call site and autocomplete entry; the comment only helps a reader already
  looking at the declaration.
