# Speed and movement

- A page is shown after one request. Its styles are inside it, trimmed to what it uses. A class that a script adds has to be written plainly in `src/client/`, as in `classList.add("name")`, or its rule is trimmed away.
- The first screen is drawn before the rest of the page is worked out.
- Fonts hold only the letters the site uses. The accented ones are in a second file that a browser fetches when a page has one.
- GSAP waits until the page is loaded and quiet, or until the reader scrolls or presses something.
- Chrome and Edge prepare a page when the pointer rests on its link. Other browsers fetch it.

The movement uses GSAP 3.15.1 with ScrollTrigger, which ties the branch timeline and most diagrams to scrolling, and Motion 15.0.3 (formerly Framer Motion). Movement, page changes included, is off for people who ask their system for reduced motion. The footer has a "Pause motion" button, and every page is complete without scripts.
