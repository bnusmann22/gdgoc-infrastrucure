// ----- leaderboard -----
export { leaderboard };

let discussionPanelOpen = false;

function updateDiscussionViewport() {
  const panel = $("#discussionPanel");
  const backdrop = $("#discussionBackdrop");
  if (!discussionPanelOpen || !panel) return;

  const compact = window.innerWidth <= 1100;
  document.body.classList.toggle("discussion-open", compact);
  if (backdrop) backdrop.hidden = !compact;
  if (!compact) {
    panel.style.removeProperty("--discussion-viewport-height");
    panel.style.removeProperty("--discussion-bottom-offset");
    return;
  }

  const viewport = window.visualViewport;
  const height = viewport?.height || window.innerHeight;
  const bottom = viewport
    ? Math.max(
        0,
        window.innerHeight - viewport.offsetTop - viewport.height,
      )
    : 0;
  panel.style.setProperty("--discussion-viewport-height", `${height}px`);
  panel.style.setProperty("--discussion-bottom-offset", `${bottom}px`);
}

function trackDiscussionViewport(track) {
  const action = track ? "addEventListener" : "removeEventListener";
  window[action]("resize", updateDiscussionViewport);
  window.visualViewport?.[action]("resize", updateDiscussionViewport);
  window.visualViewport?.[action]("scroll", updateDiscussionViewport);
}

function setDiscussionPanelOpen(open, restoreFocus = false) {
  const layout = $("#leaderboardLayout");
  const panel = $("#discussionPanel");
  const backdrop = $("#discussionBackdrop");
  const toggle = $("#discussionToggle");
  if (!layout || !panel || !toggle) return;

  discussionPanelOpen = open;
  panel.hidden = !open;
  layout.classList.toggle("has-discussion", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.innerHTML = `${ic(open ? "close" : "forum")}${open ? "Close discussions" : "Open discussions"}`;

  if (open) {
    trackDiscussionViewport(true);
    updateDiscussionViewport();
    $("#discussionTitle").focus({ preventScroll: true });
  } else {
    trackDiscussionViewport(false);
    panel.style.removeProperty("--discussion-viewport-height");
    panel.style.removeProperty("--discussion-bottom-offset");
    document.body.classList.remove("discussion-open");
    if (backdrop) backdrop.hidden = true;
    if (restoreFocus) toggle.focus();
  }
}

async function leaderboard() {
  if (discussionPanelOpen) setDiscussionPanelOpen(false);
  view.innerHTML = `<div class="page-head leaderboard-page-head"><div><p class="eyebrow">Leaderboard</p><h1>Cluster leaderboard</h1>
      <p class="muted">XP comes from labs, quizzes, milestones, drills and consistent journaling. It rewards steady work, not speed.</p>
      </div><button class="btn discussion-toggle" id="discussionToggle" type="button" aria-controls="discussionPanel" aria-expanded="false">${ic("forum")}Open discussions</button>
    </div>
    <div class="leaderboard-layout" id="leaderboardLayout">
      <div class="leaderboard-main">
        <div id="lbSpot"></div>
        <section class="card">
          <p class="lb-scroll-hint muted small">Swipe horizontally to see all columns.</p>
          <div class="lb-scroll" role="region" aria-label="Cluster leaderboard. Scroll horizontally to view all columns." tabindex="0">
            <div id="lb" class="pad">${ic("progress_activity", "spin")} Loading…</div>
          </div>
          ${Store.mode === "local" ? `<p class="pad muted small">${ic("info")} Local mode: only you are shown. Connect Firebase (see README) to rank the whole cluster.</p>` : ""}
        </section>
      </div>
      <aside class="discussion-panel" id="discussionPanel" aria-labelledby="discussionTitle" hidden>
        <div class="discussion-panel-head">
          <div>
            <p class="eyebrow">Leaderboard</p>
            <h2 id="discussionTitle" tabindex="-1">Discussions</h2>
          </div>
          <button class="icon-btn discussion-close" id="discussionClose" type="button" aria-label="Close discussions">${ic("close")}</button>
        </div>
        <div class="discussion-feed" aria-live="polite">
          <div class="discussion-empty">
            <span class="discussion-empty-icon">${ic("forum")}</span>
            <h3>No discussions yet</h3>
            <p>Discussion threads and replies will appear here.</p>
          </div>
        </div>
        <div class="discussion-composer">
          <label class="field" for="discussionDraft">
            <span>Write a comment</span>
            <textarea id="discussionDraft" rows="3" maxlength="1000" placeholder="Start a discussion…"></textarea>
          </label>
          <p class="discussion-draft-note" id="discussionDraftNote">Phase 1 preview: drafts are not saved or shared. Mentions will be connected in a later phase.</p>
          <div class="discussion-composer-actions">
            <button class="btn primary" type="button" disabled aria-describedby="discussionDraftNote">${ic("send")}Send</button>
          </div>
        </div>
      </aside>
    </div>
    <div class="discussion-backdrop" id="discussionBackdrop" aria-hidden="true" hidden></div>`;

  $("#discussionToggle").onclick = () =>
    setDiscussionPanelOpen(!discussionPanelOpen);
  $("#discussionClose").onclick = () => setDiscussionPanelOpen(false, true);
  $("#discussionBackdrop").onclick = () => setDiscussionPanelOpen(false);

  getSpotlights().then((spots) => {
    const el = $("#lbSpot");
    if (el && spots[0]) el.innerHTML = spotlightCard(spots[0]);
  });
  let rows;
  try {
    rows = await Store.leaderboard();
  } catch (e) {
    console.error(e);
    $("#lb").innerHTML =
      `<p class="muted">Couldn't load the leaderboard. Check your connection.</p>`;
    return;
  }

  if (!$("#lb")) return;
  // Members write their own leaderboard entry, so never trust these to be numbers.
  rows = rows.map((r) => ({
    ...r,
    xp: Number(r.xp) || 0,
    pct: Number(r.pct) || 0,
    streak: Number(r.streak) || 0,
  }));
  const career = (id) => D.careers.find((c) => c.id === id)?.name || "";
  const moduleTag = (r) => {
    if (r.currentModule === "complete" || r.pct >= 100) {
      return { text: "Track complete", col: "green" };
    }
    if (r.me && !r.currentModule) {
      const current = currentModule();
      if (!current) return { text: "Track complete", col: "green" };
      return { text: `M${current.week} · ${current.tag}`, col: "blue" };
    }
    const module = D.modules.find((m) => m.id === r.currentModule);
    if (!module) return { text: "Module not reported", col: "muted" };
    return {
      text: `M${module.week} · ${module.tag}`,
      col: "blue",
    };
  };
  $("#lb").outerHTML =
    `<div class="lb-list" role="table" aria-label="Cluster leaderboard">
      <div class="lb-header" role="row">
        <span role="columnheader">Rank</span>
        <span role="columnheader">Member</span>
        <span role="columnheader">Current module</span>
        <span role="columnheader">Progress</span>
        <span role="columnheader">Streak</span>
        <span role="columnheader">XP</span>
      </div>
      ${rows.map((r, i) => {
        const current = moduleTag(r);
        return `<article class="lb-row ${r.me ? "me" : ""}" role="row">
          <div class="lb-rank" role="cell">
            <span class="lb-cell-label">Rank</span>
            ${i < 3 ? `<span class="medal m${i + 1}">${i + 1}</span>` : i + 1}
          </div>
          <div class="lb-member" role="cell">
            <span class="lb-cell-label">Member</span>
            <div class="who"><span class="avatar sm">${esc(initials(r.name))}</span><div>
              <b>${esc(r.name)}${r.me ? " (you)" : ""}</b>
              <span class="muted small">${esc(r.level)}${/\d/.test(r.level) ? " Level" : ""}${r.department ? ` · ${esc(r.department)}` : ""}</span>
            </div></div>
            ${career(r.career) ? `<span class="lb-track muted small">${esc(career(r.career))}</span>` : ""}
          </div>
          <div class="lb-module" role="cell">
            <span class="lb-cell-label">Current module</span>
            ${chip(current.text, current.col)}
          </div>
          <div class="lb-progress" role="cell">
            <span class="lb-cell-label">Progress</span>
            <div class="lb-progress-data">
              ${bar(r.pct, "green")}
              <span class="small muted">${r.pct}%</span>
            </div>
          </div>
          <div class="lb-streak-count" role="cell">
            <span class="lb-cell-label">Streak</span>
            <b>${r.streak}d</b>
          </div>
          <div class="lb-xp" role="cell"><span class="lb-cell-label">XP</span><b>${r.xp}</b></div>
        </article>`;
      }).join("")}
    </div>`;
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && discussionPanelOpen) {
    setDiscussionPanelOpen(false, true);
  }
});

window.addEventListener("hashchange", () => {
  if (discussionPanelOpen) setDiscussionPanelOpen(false);
});
