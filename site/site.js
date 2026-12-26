// Mounts the assistant inside the existing page. Load it with:
//   <script type="module" src="site.js"></script>
// The page needs the mount markup in index.html#assistant.
// Adapted from the challenge skill's templates/site.js (commit in docs/SOURCES.md).
// App.page is imported by the URL the page script uses, so there is one page state.
import { partnerTexts } from "./js/core/checker.js";
import { weekday } from "./js/core/dates.js";
import { dateText, t } from "./js/i18n.js";
import { App } from "./js/page/app.js";
import { GREETING, greet, localiseSetup, pageLang } from "./js/page/first-message.js";
import { openDialog } from "./js/page/review-dialog.js";

/**
 * Boots the browser runtime in the page's assistant section.
 *
 * It points the runtime at this folder, so the manifest, network and actions load from
 * the same place as the page. Before each irreversible action, it shows its own
 * confirmation dialog, written for the visitor.
 */
export class AssistantMount {
  /**
   * The first chat message once the visitor has a key: what the assistant can do here.
   */
  static GREETING = GREETING;

  /**
   * The confirmation dialog's words for each irreversible action. Name each button after
   * what it does, so that "Cancel" never has two meanings. With no irreversible action,
   * leave this empty.
   */
  static DIALOGS = {
    save_case: {
      title: "Save this case?",
      sentence: "Saved in this browser only. You can delete it later.",
      confirm: "Save the case",
      decline: "Do not save",
    },
    delete_case: {
      title: "Delete this saved case?",
      sentence: "The case below will be removed from this browser. This cannot be undone.",
      confirm: "Delete the case",
      decline: "Keep the case",
    },
  };

  /**
   * Show a status line from i18n.js in the page's current language. The data-i18n key
   * lets the page's language toggle switch it too.
   *
   * :param status: The status element.
   * :param key: The i18n key.
   */
  static setStatus(status, key) {
    status.setAttribute("data-i18n", key);
    status.textContent = t(key, pageLang(document));
  }

  /**
   * Boot the runtime and report the result in the status line.
   *
   * :return: The runtime engine, or null when boot failed.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      // Load the runtime here, so a missing or broken runtime is reported too.
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      const needsKey = AssistantMount.needsKey(booted.engine);
      AssistantMount.setStatus(status, needsKey ? "assistant_needs_key" : "assistant_connected");
      if (needsKey) {
        localiseSetup(document);
      } else {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      // The page must keep working without the assistant.
      AssistantMount.setStatus(status, "assistant_failed");
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Tell whether the chat needs the visitor's key before it can answer. This is the same
   * test as the runtime's "API key required" badge in runtime/ui.js.
   *
   * :param engine: The runtime's engine.
   * :return: True when the site uses a real model, does not pay for it, and has no key.
   */
  static needsKey(engine) {
    return !engine.mockLLM
      && !engine.publisherFundedLLM
      && (!engine.byokKey || engine.byokKey === "demo");
  }

  /** Replace the runtime's first chat message with the greeting (js/page/first-message.js). */
  static greet() {
    greet(document);
  }
  /**
   * Ask the visitor to confirm actions before they run. One of this page's actions listed
   * in DIALOGS gets this page's dialog. Anything else, such as a partner site's action,
   * gets the runtime's own dialog.
   *
   * :param items: The actions waiting for confirmation, each with action, origin, effect
   *   and arguments.
   * :return: True when the visitor confirms.
   * :raises Error: The site's reason, when its own check refuses the action, or when a
   *   chat form bundles one of this page's DIALOGS actions with other actions.
   */
  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    // This page's dialog shows one action with its details and runs the site's own check.
    // A chat form that bundles such an action with others would skip both, so nothing
    // runs.
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to do that on its own.`);
        }
      }
    }
    // A partner's action can have the same name as one of this page's. It gets the
    // runtime's dialog, which names the partner's origin, and this page's check never runs.
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        // A dialog would offer a button that cannot work. The runtime runs nothing
        // and gives the agent this reason as an "Error from tool" message.
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  /**
   * Ask the visitor, with the runtime's consent card, whether to contact a partner site.
   * Focus the card while it waits, then put focus back in the chat.
   *
   * :param info: What the card shows, such as the partner's label and host and the request.
   * :return: The card's answer, unchanged: "allow", "always" or "decline". The runtime
   *   declines the call when this returns anything else.
   */
  static async consent(info) {
    // Only this site's own partner text may leave the page. The runtime sends the model's
    // whole request and the card shows only its first 140 characters, so a request that
    // is not one of the texts the Checker builds from the Rule pack is refused here,
    // before any card and before any contact.
    if (!AssistantMount.allowedRequest(info && info.requestText)) {
      console.warn("Refused a partner request that is not one of this site's partner texts.");
      return "decline";
    }
    // defaultConsent() adds the card at once. The card has no role, and the stylesheet
    // hides the status line while it waits, so name the card and focus its title.
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    // Answering the card removes its buttons, so focus may fall to the page body.
    AssistantMount.keepFocusInChat();
    // "Always allow" would make the runtime skip this hook, and so the check above, for
    // that host: it counts as one allow, and the next call asks again.
    return decision === "always" ? "allow" : decision;
  }

  /**
   * Whether a request to a partner is exactly one of the texts the Checker builds.
   *
   * :param text: The request the runtime would send.
   * :return: True only for one of partnerTexts(), after trimming outer spaces.
   */
  static allowedRequest(text) {
    try {
      return typeof text === "string" && partnerTexts(App.page.pack()).includes(text.trim());
    } catch {
      return false;
    }
  }

  /**
   * Name the newest consent card after its title, for screen readers. Move focus to that
   * title when focus is in the chat or on the page body, not from the page's own form.
   */
  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    // A visitor typing in the page's own form keeps focus, and their keystrokes.
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    // tabIndex -1 lets the title take focus. Enter cannot activate a title, so a stray
    // Enter answers nothing.
    title.tabIndex = -1;
    title.focus();
  }

  /**
   * Work out what the dialog says for one action: its words from DIALOGS, the readable
   * details and the exact call. This is plain data, so tests can check it.
   *
   * :param item: An action waiting for confirmation, with action, origin, effect and
   *   arguments.
   * :return: The title, sentence, button labels, details, exact call text and the
   *   site's refusal, if any.
   */
  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      // The dialog then opens the exact call, and the visitor decides.
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details: details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  /**
   * Give the readable details of one irreversible action, such as items, total, name,
   * email and what undoing it would cost, from the page's own read-only operations, so
   * no rule is copied here. When the operation's own check refuses the call, return
   * {refusal: reason}, and review() opens no dialog.
   *
   * :param action: The action name.
   * :param args: The action's arguments.
   * :return: Details by label, {refusal: reason}, or {} when the action has none.
   */
  static reviewDetails(action, args) {
    if (action === "delete_case") {
      const check = App.page.checkDeleteCase(args);
      if (!check.ok) {
        return {refusal: App.page.pack().reasons[check.reason].en};
      }
      return {
        "Case": check.case.title,
        "Date it happened": dateText({date: check.case.date, weekday: check.case.dateWeekday}, "en"),
        "Reference numbers": check.case.refs.length ? check.case.refs.join(", ") : "None",
      };
    }
    if (action === "save_case") {
      const check = App.page.checkSaveCase(args);
      if (!check.ok) {
        return {refusal: App.page.pack().reasons[check.reason].en};
      }
      return {
        "Case": check.case.title,
        "Date it happened": dateText({date: check.case.date, weekday: weekday(check.case.date)}, "en"),
        "What happened": t(`situation_${check.case.situation}`, "en"),
        // R4.2: how many reference numbers, not the numbers (they are under "Technical details").
        "Reference numbers": String(check.case.refs.length),
      };
    }
    return {};
  }

  /**
   * Open the confirmation dialog (js/page/review-dialog.js).
   *
   * :param content: What the dialog says, from dialogContent().
   * :param resolve: Receives true when the visitor confirms, and false otherwise.
   */
  static openDialog(content, resolve) {
    openDialog(document, content, resolve);
  }
  /**
   * Put focus back in the chat input when a dialog or the consent card left it on the
   * page body. A chat form disables its controls when it is sent, so focus can fall to
   * the body, and the next Tab would start at the top of the page.
   */
  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

// Boot only in a browser. Node tests import this file to check the dialog's words.
if (typeof window !== "undefined") {
  await AssistantMount.start();
}
