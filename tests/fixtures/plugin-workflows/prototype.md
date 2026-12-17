# Prototype fixture checks

Open the starter's `index.html` in a browser. Reset before an independent run. Use sample values such as `reviewer@example.test`, “Sample item” and “Keep this note”.

| Setup | Expect before action | Exercise and expect |
|---|---|---|
| Sign in jump | R1 absent under On this screen | Invalid email displays an error. Valid email followed by Account shows the actual address and credits R1. |
| New item jump | R4 absent | Empty title displays the error and credits R4a. Saving a valid title opens the new draft and credits R4. |
| Failed item jump | R6 absent | Retry with “Next call fails” off. R6 appears only when the item finishes with its original title and note. |
| Tablet jump | R9 absent under On this screen | R9 appears in Exercises to try. Switch platform, device and orientation to inspect each combination. |

Also force a submission to fail, then retry it successfully. Open Delete and dismiss it with Escape, then open it again and switch role. Both dismissals preserve the item. Use flow jumps and browser Back/Forward before resetting. The created item survives navigation and disappears only on reset. Check the browser's page errors and network requests. The starter needs only its local assets.
