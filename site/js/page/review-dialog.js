// @ts-check
// The assistant's confirmation dialog for this page's irreversible actions (moved from
// site.js, ui-redesign Task 5). DOM only; the words come from AssistantMount.DIALOGS.
/**
 * Open the confirmation dialog: a question, a plain sentence, the readable details,
 * the exact call under "Technical details", and two buttons.
 * @param {Document} doc
 * @param {{title: string, sentence: string, exact: string, details: Record<string, unknown>, confirm: string, decline: string}} content
 *   What the dialog says, from AssistantMount.dialogContent().
 * @param {(confirmed: boolean) => void} resolve Receives true when the visitor confirms, and false otherwise.
 */
export function openDialog(doc, content, resolve) {
  const dialog = doc.createElement("dialog");
  dialog.className = "assistant-review";
  dialog.setAttribute("aria-labelledby", "assistant-review-title");
  const heading = doc.createElement("h2");
  heading.id = "assistant-review-title";
  heading.textContent = content.title;
  // Start on the heading, which Enter cannot activate, so a stray Enter confirms nothing.
  heading.tabIndex = -1;
  heading.autofocus = true;
  const sentence = doc.createElement("p");
  sentence.textContent = content.sentence;
  dialog.append(heading, sentence);
  const exact = doc.createElement("details");
  const exactLabel = doc.createElement("summary");
  exactLabel.textContent = "Technical details";
  const exactText = doc.createElement("pre");
  exactText.textContent = content.exact;
  exact.append(exactLabel, exactText);
  const entries = Object.entries(content.details);
  if (entries.length) {
    const list = doc.createElement("dl");
    for (const [label, value] of entries) {
      const term = doc.createElement("dt");
      term.textContent = label;
      const description = doc.createElement("dd");
      description.textContent = String(value);
      list.append(term, description);
    }
    dialog.append(list);
  } else {
    // Without readable details, open the exact call, so the visitor still sees it.
    exact.open = true;
  }
  const confirmButton = doc.createElement("button");
  confirmButton.textContent = content.confirm;
  confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
  const declineButton = doc.createElement("button");
  declineButton.className = "assistant-decline";
  declineButton.textContent = content.decline;
  declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
  // Escape also closes the dialog, without "confirm".
  dialog.addEventListener("close", finishDialog.bind(null, dialog, resolve));
  dialog.append(exact, confirmButton, declineButton);
  doc.body.append(dialog);
  dialog.showModal();
}

/**
 * Remove the closed dialog and report the visitor's choice.
 * @param {HTMLDialogElement} dialog The dialog that just closed.
 * @param {(confirmed: boolean) => void} resolve Receives true when the visitor pressed the confirm button.
 */
export function finishDialog(dialog, resolve) {
  dialog.remove();
  resolve(dialog.returnValue === "confirm");
}

