# Design phase

The skeleton step of the `sf-saas`, `sf-mobile` and `sf-desktop` skills runs
this first (`sf-mobile` in its own design system's Storybook). It starts from
`PRODUCT.md`: the brand personality, the references (products whose look the
user likes), the anti-references, the design principles and the accessibility
commitment.

1. **Directions.** Two or three brand directions, each a
   `Design/Directions/<Name>` story in `src/design/directions/` with its own
   token values scoped to a wrapper class. Each shows the colour tokens, the
   type scale, the logo and a few primitives (buttons, a card, an input), in
   light and dark. Each direction imports its own fonts in its scoped CSS.
   The user picks one. Its values and font imports move into `globals.css`;
   the direction stories, their CSS and the font packages only the unpicked
   directions used are deleted.
2. **Brand.** A `Design/Brand` story showing the live tokens of both themes,
   the type scale and the `Logo`. It stays as the reference for the tokens.
3. **Key screens.** Two or three screens the plan needs, built as `ui.md`
   says ("Screens"): the
   signed-in shell around the product's home, one more kind of page from the
   plan (a list, a detail view or a settings form), and the marketing home when
   the product has a site. Sign-in isn't a key screen: its UI is the auth
   provider's (`auth.md`). Add only the starter patterns (`ui.md`) those screens
   use.

**The logo** is the product name set in the brand font plus a simple geometric
SVG mark, which is also the favicon. No illustrative logo.
