// ==UserScript==
// @name         Old Reddit Mobile Layout
// @namespace    https://github.com/sayhiben/reddit-comment-stream
// @version      1.0.0
// @description  Toggle a phone-friendly layout on old Reddit, including subreddit comment feeds.
// @author       sayhiben
// @license      MIT
// @homepageURL  https://github.com/sayhiben/reddit-comment-stream
// @supportURL   https://github.com/sayhiben/reddit-comment-stream/issues
// @updateURL    https://raw.githubusercontent.com/sayhiben/reddit-comment-stream/main/dist/old-reddit-mobile.meta.js
// @downloadURL  https://raw.githubusercontent.com/sayhiben/reddit-comment-stream/main/dist/old-reddit-mobile.user.js
// @match        https://old.reddit.com/*
// @grant        none
// @inject-into  content
// @run-at       document-end
// @noframes
// ==/UserScript==

(() => {
  // src/old-reddit-mobile.css
  var old_reddit_mobile_default = '/* Mounted only while the user has enabled the mobile layout. */\nhtml, body {\n  min-width: 0 !important;\n  width: auto !important;\n  margin: 0 !important;\n}\nbody {\n  display: flex;\n  flex-direction: column;\n  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;\n  -webkit-text-size-adjust: 100%;\n}\nbody > .content, body > .side, #header {\n  box-sizing: border-box;\n  min-width: 0 !important;\n  max-width: 100%;\n}\nbody > .content {\n  margin: 0 !important;\n  padding: 8px !important;\n  width: 100% !important;\n}\n/* Old Reddit puts the sidebar before the listing in the document. Keep its\n   search, subreddit links and moderation tools accessible after the listing. */\nbody > .side {\n  order: 1;\n  float: none;\n  position: static !important;\n  width: auto !important;\n  margin: 12px 8px !important;\n}\nbody > .footer-parent, body > .debuginfo { order: 2; }\n.side input, .side .spacer, .footer-parent .footer { box-sizing: border-box; max-width: 100%; }\n.footer-parent .footer { width: auto; white-space: normal; }\n.footer .col { margin: 4px; padding: 0 5px; }\n\n#header { height: auto !important; min-height: 0 !important; }\n#header-bottom-left, #header-bottom-right {\n  position: static !important;\n  box-sizing: border-box;\n  max-width: 100%;\n  height: auto;\n  white-space: normal;\n}\n#header-bottom-right { padding: 6px 8px; font-size: 13px; line-height: 1.9; }\n#header-img { max-width: 100%; height: auto; }\n#header .tabmenu {\n  display: flex;\n  overflow-x: auto;\n  margin: 4px 0 0;\n  padding: 0 4px;\n  white-space: nowrap;\n}\n#header .tabmenu li { flex: none; margin: 0 2px; }\n#header .tabmenu a, .nav-buttons a {\n  display: inline-block;\n  padding: 8px;\n  font-size: 14px;\n}\n.content .menuarea, .content .pagename, .content .nextprev { white-space: normal; }\n.content :is(.sitetable, .thing, .entry, .usertext, .usertext-edit, .md) {\n  box-sizing: border-box;\n  min-width: 0;\n  max-width: 100%;\n}\n.content :is(.tagline, .title, .parent, .md, .nextprev) {\n  white-space: normal;\n  overflow-wrap: anywhere;\n}\n.content .thing.comment {\n  border-left: 2px solid #b9cdd2;\n  margin: 0 0 6px;\n  padding: 5px 0 5px 4px;\n}\n.comment .child, .comment .child .sitetable {\n  margin-left: 0 !important;\n  padding-left: 0;\n  border-left: 0;\n}\n/* A long branch should still leave room to read the innermost comment. */\n.comment .comment .comment .comment .comment .child .comment {\n  margin-left: 0;\n  padding-left: 0;\n  border-left-width: 0;\n}\n.content .thing .tagline { font-size: 13px; line-height: 1.65; }\n.content .thing .md { font-size: 16px; line-height: 1.5; }\n.content .thing .md p { margin: .45em 0; }\n.content .md :is(img, video, iframe), .content .thumbnail img { max-width: 100%; }\n.content .md :is(img, video) { height: auto; }\n.content .md pre, .content .md table { max-width: 100%; overflow-x: auto; }\n.content .md table { display: block; }\n.content .usertext textarea { box-sizing: border-box; width: 100%; max-width: 100%; font-size: 16px; }\n.content .flat-list.buttons { white-space: normal; line-height: 2.2; }\n.content .flat-list.buttons > li { white-space: nowrap; }\n.content .flat-list.buttons > li a { padding: 5px 3px; font-size: 13px; }\n.content .morecomments a, .content .deepthread a { padding-block: 5px; line-height: 2; }\n\n/* On /r/<sub>/comments/ each top-level listing item is a comment. Its\n   .parent line identifies the post; .entry contains the comment and actions.\n   Match the markup so pagination and query strings get the same layout. */\nbody > .content > .sitetable > .thing.comment {\n  padding: 10px 6px 12px;\n  margin: 0;\n  border-left: 0;\n  border-bottom: 1px solid #b9cdd2;\n}\n.content > .sitetable > .comment > .parent {\n  margin: 0 0 5px;\n  font-size: 13px;\n  line-height: 1.45;\n}\n.content > .sitetable > .comment > .parent a.title {\n  font-size: 15px;\n  font-weight: 600;\n  white-space: normal;\n}\n.content > .sitetable > .comment > .midcol { margin-inline: 0 6px; }\n.content > .sitetable > .comment > .entry { margin: 0; }\n.content .nav-buttons { margin: 12px 0; }\n';

  // src/old-reddit-mobile.js
  function install() {
    const header = document.querySelector("#header");
    if (location.hostname !== "old.reddit.com" || window.top !== window.self || !header || !document.querySelector("#header-bottom-left") || document.getElementById("orm-layout-toggle")) return;
    const key = "old-reddit-mobile:enabled";
    const host = document.createElement("div");
    host.id = "orm-layout-toggle";
    const root = host.attachShadow({ mode: "open" });
    const toggleCSS = document.createElement("style");
    toggleCSS.textContent = `
    :host { all: initial; display: block; position: relative; background: #f4f7f8; }
    button { display: inline-flex; align-items: center; gap: .6em; padding: .4em .9em;
      min-height: max(42px, 2.3em); font: 600 clamp(15px, 3.8vw, 30px)/1.2 system-ui, sans-serif;
      border: 0; background: transparent; color: #164952; cursor: pointer; }
    button:focus-visible { outline: 2px solid #167387; outline-offset: -3px; }
    span { font-size: .8em; padding: .2em .6em; border-radius: 1em; background: #dee4e6; }
    button[aria-pressed=true] span { background: #126479; color: white; }
    @media (min-width: 801px) and (pointer: fine) { button { font-size: 14px; min-height: 32px; } }
  `;
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", "Mobile layout");
    const status = document.createElement("span");
    button.append("Mobile layout", status);
    root.append(toggleCSS, button);
    header.before(host);
    const style = document.createElement("style");
    style.textContent = old_reddit_mobile_default;
    let viewport;
    let originalContent;
    let createdViewport;
    function apply(enabled2) {
      if (enabled2) {
        viewport = document.querySelector('meta[name="viewport" i]');
        createdViewport = !viewport;
        if (!viewport) viewport = document.createElement("meta");
        originalContent = viewport.getAttribute("content");
        viewport.name = "viewport";
        viewport.content = "width=device-width, initial-scale=1";
        if (createdViewport) document.head.append(viewport);
        document.head.append(style);
      } else if (style.isConnected) {
        style.remove();
        if (createdViewport) viewport.remove();
        else if (originalContent === null) viewport.removeAttribute("content");
        else viewport.content = originalContent;
      }
      button.setAttribute("aria-pressed", String(enabled2));
      status.textContent = enabled2 ? "On" : "Off";
    }
    let enabled = screen.width <= 800 || matchMedia("(max-width: 800px)").matches;
    try {
      const saved = localStorage.getItem(key);
      if (saved === "on" || saved === "off") enabled = saved === "on";
    } catch {
    }
    apply(enabled);
    button.addEventListener("click", () => {
      enabled = !enabled;
      apply(enabled);
      try {
        localStorage.setItem(key, enabled ? "on" : "off");
      } catch {
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, { once: true });
  else install();
})();
