// ----- leaderboard -----
export { leaderboard };

async function leaderboard() {
  view.innerHTML = `<div class="page-head"><p class="eyebrow">Leaderboard</p><h1>Cluster leaderboard</h1>
      <p class="muted">XP comes from labs, quizzes, milestones, drills and consistent journaling. It rewards steady work, not speed.</p></div>
      <div id="lbSpot"></div>
      <section class="card">
        <p class="lb-scroll-hint muted small">Swipe horizontally to see all columns.</p>
        <div class="lb-scroll" role="region" aria-label="Cluster leaderboard. Scroll horizontally to view all columns." tabindex="0">
          <div id="lb" class="pad">${ic("progress_activity", "spin")} Loading…</div>
        </div>
        ${Store.mode === "local" ? `<p class="pad muted small">${ic("info")} Local mode: only you are shown. Connect Firebase (see README) to rank the whole cluster.</p>` : ""}
      </section>`;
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
