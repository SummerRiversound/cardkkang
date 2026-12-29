// 카드깡 시뮬레이터 site: the preview video and store shots first, then a pack to tear on the page.
(function () {
  // the words live in text.json, which tools/site/build.py also writes into the static pages
  const D = window.DATA;
  const T = D.text;
  const t = k => Site.t(T, k);
  const realmId = D.realmFor[Site.lang];
  const realm = D.realms[realmId];
  const realmName = id => D.realms[id].name[Site.lang];

  // chrome
  Site.applyText(T);
  Site.langSwitch(document.querySelector(".langs"));
  document.querySelectorAll("[data-stores]").forEach(n => { n.innerHTML = Site.stores("cardkkang", n.dataset.stores, n.dataset.stores === "bar" ? "small" : ""); });
  document.querySelectorAll("[data-other]").forEach(a => { a.href = Site.home("feathernote"); });
  Site.wireSoon();

  // top: the realm's landscape under the title, the store's preview video and its seven screenshots
  document.querySelectorAll(".scape").forEach(n => { n.style.backgroundImage = `url(${realm.cover})`; });
  const art = document.querySelector(".scape .title"); art.src = `img/title-${Site.lang}.png`; art.alt = t("name");
  const clip = document.querySelector(".clip video");
  // the language pages already carry this video: setting its src again would start the load over
  if (clip.getAttribute("src") !== `media/preview-${Site.lang}.mp4`) { clip.poster = `media/preview-${Site.lang}.jpg`; clip.src = `media/preview-${Site.lang}.mp4`; }
  clip.setAttribute("aria-label", t("videoLabel"));
  // it plays by itself without sound; where it may not (Reduce Motion, Low Power Mode) it shows its controls
  if (Site.motion) clip.play().catch(() => { clip.controls = true; }); else clip.controls = true;
  document.querySelector(".strip").innerHTML = [1, 2, 3, 4, 5, 6, 7].map(n =>
    `<img loading="lazy" width="232" height="504" src="media/shot-${Site.lang}-${n}.jpg" alt="${t("shot" + n)}">`).join("");

  // tear a pack
  const s = document.getElementById("stage");
  s.querySelector(".cover").style.backgroundImage = `url(${realm.cover})`;
  const title = s.querySelector(".title"); title.src = `img/title-${Site.lang}.png`; title.alt = t("name");
  s.querySelector(".realm").textContent = realmName(realmId);
  s.querySelector(".pack .pic").style.backgroundImage = `url(${realm.cover})`;
  const pack = s.querySelector(".pack"), tear = s.querySelector(".tear"), flap = s.querySelector(".flap"), hint = s.querySelector(".hint"),
    auto = s.querySelector(".auto"), row = s.querySelector(".row"), show = s.querySelector(".showcase"), result = s.querySelector(".result"), toast = s.querySelector(".toast");
  const say = m => { toast.textContent = m; toast.classList.add("on"); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove("on"), 1100); };
  let tearing = false, minX = 1, maxX = 0, opened = false;

  function draw() {
    const by = r => Site.shuffle(realm.birds.filter(b => b.rarity === r));
    const commons = by("common"), uncommons = by("uncommon");
    // shortcut: four from common/uncommon and a rare last; the game's real odds are on the odds page.
    return [commons[0], commons[1], uncommons[0], Math.random() < .5 ? commons[2] : uncommons[1], by("rare")[0]];
  }
  function reset() {
    opened = false; tear.style.width = "0"; tear.style.opacity = 1; tear.style.transition = "";
    flap.style.transform = ""; flap.style.opacity = 1; pack.style.transform = ""; pack.style.opacity = 1;
    row.hidden = true; row.innerHTML = ""; row.style.top = ""; row.style.transform = "";
    show.hidden = true; show.innerHTML = ""; result.classList.remove("on"); auto.hidden = false; title.style.opacity = 1;
    hint.textContent = t("tearHint"); hint.style.bottom = "72px";
  }
  const rel = e => { const r = pack.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  s.addEventListener("pointerdown", e => {
    if (tuck() || opened || e.target.closest("button, a, .result")) return;
    const p = rel(e);
    if (p.y > -.2 && p.y < .3 && p.x > -.15 && p.x < 1.15) { tearing = true; minX = maxX = p.x; s.setPointerCapture(e.pointerId); }
    else if (p.y > 0 && p.y < 1 && p.x > 0 && p.x < 1) { pack.animate([{ rotate: "0deg" }, { rotate: "-2deg" }, { rotate: "2deg" }, { rotate: "0deg" }], { duration: 300, easing: "ease-out" }); say(t("inside")); }
  });
  s.addEventListener("pointermove", e => {
    if (!tearing || opened) return;
    const p = rel(e); minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    const from = Site.clamp(minX), prog = Site.clamp(Site.clamp(maxX) - from);
    tear.style.left = from * 100 + "%"; tear.style.width = prog * 100 + "%";
    if (prog > .8) open();
  });
  const stop = () => { tearing = false; if (!opened) tear.style.width = "0"; };
  s.addEventListener("pointerup", stop); s.addEventListener("pointercancel", stop);
  auto.addEventListener("click", () => { tear.style.left = 0; tear.style.transition = "width .5s ease-out"; tear.style.width = "100%"; setTimeout(open, 500); });

  function open() {
    if (opened) return; opened = true; tearing = false; auto.hidden = true; title.style.opacity = 0; hint.textContent = t("flipHint"); hint.style.bottom = "24px";
    flap.style.transform = "translate(40%,-160%) rotate(-28deg)"; flap.style.opacity = 0; tear.style.opacity = 0;
    setTimeout(() => { pack.style.transform = "translate(-50%, 60%) scale(.8)"; pack.style.opacity = 0; }, 350);
    const cards = draw(); row.hidden = false;
    cards.forEach((b, i) => { const c = Site.el(Site.cardHtml(b, Site.name(b), "deal")); c.style.animationDelay = (.45 + i * .09) + "s"; c.setAttribute("aria-label", t("flipHint")); row.append(c); });
    let flipped = 0;
    [...row.children].forEach((c, i) => {
      const go = () => { if (c.classList.contains("flip")) return; c.classList.remove("deal"); c.classList.add("flip"); c.setAttribute("aria-label", Site.name(cards[i])); if (++flipped === 5) finish(cards); };
      c.addEventListener("click", go);
      c.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
  }
  function finish(cards) {
    const rare = cards[4];
    picture = sharePicture(rare); shared = rare;
    setTimeout(() => {
      hint.textContent = "";
      row.style.top = "3%"; row.style.transform = "scale(.72)";
      show.hidden = false; show.style.top = "40%";
      const c = Site.el(Site.cardHtml(rare, Site.name(rare), "flip big")); show.append(c); Site.tilt(c);
      hint.textContent = t("tiltHint"); hint.style.bottom = "auto"; hint.style.top = "64%";
      result.querySelector(".got").textContent = t("got").replace("{n}", Site.name(rare));
      setTimeout(() => { result.classList.add("on"); hint.textContent = ""; }, 900);
    }, 450);
  }
  result.querySelector(".again").addEventListener("click", reset);

  // share: the rare card as the game's Showcase share picture (photo-share "그 순간"): the card
  // large over the realm's meadow, a dex window under it with its number, name, tier and realm
  // beside the title art. The link brings the friend to the same card first (?pull=).
  let picture = null, shared = null;
  const shareBtn = result.querySelector(".share");
  function sharePicture(b) {
    return Site.picture(1080, 1350, async (g) => {
      const [cover, bird, logo] = await Promise.all([Site.img(realm.cover), Site.img(`birds/${b.id}.png`), Site.img(`img/title-${Site.lang}.png`)]);
      g.drawImage(cover, -96, -45, 1272, 1440);
      g.fillStyle = "rgba(194,148,53,.16)"; g.fillRect(0, 0, 1080, 1350);
      Site.drawCard(g, b, bird, 220, 52, 8);
      Site.pane(g, 48, 1000, 984, 302, 4);
      const logoW = logo.width * 2, logoH = logo.height * 2, textW = 984 - logoW - 104;
      g.fillStyle = "#1a1c17"; g.textBaseline = "middle"; g.font = '700 48px "Galmuri11"';
      // the number goes over a name too long to stand beside it
      const line = `${Site.pad(b.no)} ${Site.name(b)}`, long = g.measureText(line).width > textW;
      g.fillText(long ? Site.name(b) : line, 88, long ? 1132 : 1100, textW);
      g.fillStyle = "rgba(26,28,23,.7)"; g.font = '36px "Galmuri11"';
      if (long) g.fillText(Site.pad(b.no), 88, 1068, textW);
      g.fillText(`${D.tiers[b.rarity][Site.lang]} · ${realmName(realmId)}`, 88, long ? 1204 : 1176, textW);
      g.drawImage(logo, 1032 - 36 - logoW, 1000 + (302 - logoH) / 2, logoW, logoH);
    });
  }
  shareBtn.addEventListener("click", async () => {
    if (!picture) return;
    if (Site.motion) shareBtn.animate([{ transform: "scale(1)" }, { transform: "scale(.86, 1.12)" }, { transform: "scale(1.08, .94)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
    const card = show.querySelector(".card");
    if (card && Site.motion) card.animate([{ translate: "0 0" }, { translate: "0 -14px" }, { translate: "0 0" }], { duration: 420, easing: "cubic-bezier(.34,1.56,.64,1)" });
    const url = Site.home("cardkkang") + "?pull=" + shared.id;
    const how = await Site.share(await picture, `cardkkang-${shared.id}.png`, t("shareText").replace("{n}", Site.name(shared)), url);
    if (how === "copied") say(t("copied")); else if (how === "saved") say(t("saved"));
  });

  // a friend's shared link: their card waits over the pack; a tap tucks it into the pack
  const pulled = new URLSearchParams(location.search).get("pull");
  const friendBird = pulled && Object.values(D.realms).flatMap(r => r.birds || []).find(b => b.id === pulled);
  let friend = null;
  if (friendBird) {
    friend = Site.el(`<div class="friend"><span class="chip" data-t="friend"></span>${Site.cardHtml(friendBird, Site.name(friendBird), "flip big")}</div>`);
    friend.querySelector(".chip").textContent = t("friend");
    s.append(friend); Site.tilt(friend.querySelector(".card"));
    hint.style.opacity = 0; title.style.opacity = 0;
    s.scrollIntoView();
  }
  function tuck() {
    if (!friend) return false;
    const f = friend; friend = null;
    f.classList.add("tuck"); hint.style.opacity = ""; title.style.opacity = 1;
    setTimeout(() => { f.remove(); if (Site.motion) pack.animate([{ rotate: "0deg" }, { rotate: "-3deg" }, { rotate: "3deg" }, { rotate: "0deg" }], { duration: 360, easing: "ease-out" }); }, 480);
    return true;
  }

})();
