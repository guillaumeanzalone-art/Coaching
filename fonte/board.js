//#region src/athletes.js
var e = [
	{
		id: "alexandre",
		cloudSlug: "alexandre",
		profileImage: "/Coaching/fonte/athlete-sprites/alexandre.png"
	},
	{
		id: "allan",
		cloudSlug: "allan",
		profileImage: "/Coaching/fonte/athlete-sprites/allan.png"
	},
	{
		id: "guillaume",
		cloudSlug: "guillaume",
		profileImage: "/Coaching/fonte/athlete-sprites/guillaume.png"
	},
	{
		id: "benjamin",
		cloudSlug: "benjamin",
		profileImage: "/Coaching/fonte/athlete-sprites/benjamin.png"
	},
	{
		id: "benoit",
		cloudSlug: "benoit",
		profileImage: "/Coaching/fonte/athlete-sprites/benoit.png"
	},
	{
		id: "camille",
		cloudSlug: "camille",
		profileImage: "/Coaching/fonte/athlete-sprites/camille.png"
	},
	{
		id: "carl",
		cloudSlug: "carl",
		profileImage: "/Coaching/fonte/athlete-sprites/carl.png"
	},
	{
		id: "celia",
		cloudSlug: "celia",
		profileImage: "/Coaching/fonte/athlete-sprites/celia.png"
	},
	{
		id: "charles",
		cloudSlug: "charles",
		profileImage: "/Coaching/fonte/athlete-sprites/charles.png"
	},
	{
		id: "magicarpe",
		cloudSlug: "magicarpe",
		profileImage: "/Coaching/fonte/athlete-sprites/magicarpe.png"
	},
	{
		id: "clemence",
		cloudSlug: "clemence",
		profileImage: "/Coaching/fonte/athlete-sprites/clemence.png"
	},
	{
		id: "clemosaurus",
		cloudSlug: "clemosaurus",
		profileImage: "/Coaching/fonte/athlete-sprites/clemosaurus.png"
	},
	{
		id: "dorian",
		cloudSlug: "dorian",
		profileImage: "/Coaching/fonte/athlete-sprites/dorian.png"
	},
	{
		id: "duane",
		cloudSlug: "duane",
		profileImage: "/Coaching/fonte/athlete-sprites/duane.png"
	},
	{
		id: "flop",
		cloudSlug: "flop",
		profileImage: "/Coaching/fonte/athlete-sprites/flop.png"
	},
	{
		id: "hugo",
		cloudSlug: "hugo",
		profileImage: "/Coaching/fonte/athlete-sprites/hugo.png"
	},
	{
		id: "janel",
		cloudSlug: "janel",
		profileImage: "/Coaching/fonte/athlete-sprites/janel.png"
	},
	{
		id: "jolan",
		cloudSlug: "jolan",
		profileImage: "/Coaching/fonte/athlete-sprites/jolan.png"
	},
	{
		id: "jonathan",
		cloudSlug: "jonathan",
		profileImage: "/Coaching/fonte/athlete-sprites/jonathan-bull.png"
	},
	{
		id: "kaoutar",
		cloudSlug: "kaoutar",
		profileImage: "/Coaching/fonte/athlete-sprites/kaoutar.png"
	},
	{
		id: "killian",
		cloudSlug: "killian",
		profileImage: "/Coaching/fonte/athlete-sprites/killian.png"
	},
	{
		id: "lou",
		cloudSlug: "lou",
		profileImage: "/Coaching/fonte/athlete-sprites/lou.png"
	},
	{
		id: "louis",
		cloudSlug: "louis",
		profileImage: "/Coaching/fonte/athlete-sprites/louis.png"
	},
	{
		id: "lucine",
		cloudSlug: "lucine",
		profileImage: "/Coaching/fonte/athlete-sprites/lucine.png"
	},
	{
		id: "malo",
		cloudSlug: "malo",
		profileImage: "/Coaching/fonte/athlete-sprites/malo.png"
	},
	{
		id: "marvin",
		cloudSlug: "marvin",
		profileImage: "/Coaching/fonte/athlete-sprites/marvin.png"
	},
	{
		id: "matthieu",
		cloudSlug: "Matthieu",
		profileImage: "/Coaching/fonte/athlete-sprites/matthieu.png"
	},
	{
		id: "maxence",
		cloudSlug: "maxence",
		profileImage: "/Coaching/fonte/athlete-sprites/maxence.png"
	},
	{
		id: "metaknight",
		cloudSlug: "metaknight",
		profileImage: "/Coaching/fonte/athlete-sprites/metaknight.png"
	},
	{
		id: "noe",
		cloudSlug: "Noe",
		profileImage: "/Coaching/fonte/athlete-sprites/noe.png"
	},
	{
		id: "rudy",
		cloudSlug: "rudy",
		profileImage: "/Coaching/fonte/athlete-sprites/rudy.png"
	},
	{
		id: "sarah",
		cloudSlug: "sarah",
		profileImage: "/Coaching/fonte/athlete-sprites/sarah.png"
	},
	{
		id: "saya",
		cloudSlug: "saya",
		profileImage: "/Coaching/fonte/athlete-sprites/saya.png"
	},
	{
		id: "serena",
		cloudSlug: "serena",
		profileImage: "/Coaching/fonte/athlete-sprites/serena.png"
	},
	{
		id: "timothee",
		cloudSlug: "timothee",
		profileImage: "/Coaching/fonte/athlete-sprites/timothee.png"
	},
	{
		id: "tom",
		cloudSlug: "tom",
		profileImage: "/Coaching/fonte/athlete-sprites/tom.png"
	},
	{
		id: "gibertini",
		cloudSlug: "gibertini",
		profileImage: "/Coaching/fonte/athlete-sprites/gibertini.png"
	},
	{
		id: "yann",
		cloudSlug: "yann",
		profileImage: "/Coaching/fonte/athlete-sprites/yann.png"
	}
];
//#endregion
//#region src/athlete-sprites.js
function t(e) {
	return String(e || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}
var n = /* @__PURE__ */ new Map();
for (let r of e) {
	let e = { avatar: r.profileImage };
	r.id === "alexandre" && (e.gameBase = "/valebrume/ultimate/new-art/characters/portier/");
	for (let i of [
		r.id,
		r.cloudSlug,
		r.name
	]) i && n.set(t(i), e);
}
for (let [e, t] of Object.entries({
	portier: "alexandre",
	alexandreportier: "alexandre",
	guillaumeanzalone: "guillaume",
	lucinebethune: "lucine",
	theflop: "flop",
	clarametaknight: "metaknight"
})) n.set(e, n.get(t));
function r(e) {
	return n.get(t(e)) || null;
}
//#endregion
//#region src/rpg-class-labels.js
var i = {
	warrior: "Guerrier",
	archer: "Archer",
	mage: "Mage"
}, a = {
	squat: "Les Pics de la Charge",
	bench: "La Grande Forge",
	deadlift: "Les Mines du Tirage",
	camp: "Le Camp des Écuyers"
}, o = "/Coaching/fonte/", s = (e) => Number(e).toLocaleString("fr-FR"), c = (e) => String(e).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;"), l = (e, t) => `<img width="${t}" height="${t}" alt="" src="${o}assets/rpg/${e}.png">`, u = (e) => e >= 40 ? "Légende" : e >= 30 ? "Seigneur de Fonte" : e >= 20 ? "Champion" : e >= 10 ? "Chevalier de la Barre" : e >= 5 ? "Porte-Fonte" : "Écuyer";
function d(e, t) {
	let n = r(e.avatar)?.avatar, o = Number(e.level), d = Object.hasOwn(i, e.rpg_class) ? i[e.rpg_class] : "Classe non choisie", f = [
		"",
		"gold",
		"silver",
		"bronze"
	][e.rank];
	return `<li class="fonte-player ${e.me ? "fonte-me" : ""}">
    <span class="fonte-rank">${t ? l("icons/medal_" + f, 32) : ""}${e.rank ? "#" + e.rank : "—"}</span>
    <span class="fonte-avatar">${n ? `<picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="${/\/(celia|jonathan-bull|lucine|timothee)\.png$/.test(n) ? n : n.replace(/\.png$/, "-still.png")}">
      <img width="64" height="64" alt="" decoding="async" loading="${t ? "eager" : "lazy"}" src="${n}"></picture>` : l("avatars/avatar_default", 64)}</span>
    <div><strong>${c(e.pseudo)}${e.me ? " · Moi" : ""}</strong>
      <small>${o > 0 ? "Niv. " + o + " · " + u(o) : "Niveau non renseigné"}</small>
      <small>${d}</small>
      ${t ? "" : `<small>${a[e.favorite] || "Région à découvrir"}</small>`}
    </div>
    <b>${s(e.xp)} XP</b>
    ${!t && a[e.favorite] ? l("icons/emblem_" + e.favorite, 32) : ""}
  </li>`;
}
function f(e) {
	let t = e.filter((e) => e.rank && e.rank <= 3), n = e.find((e) => e.me);
	return `<div class="fonte-hall">
    <h2>La Taverne de la Fonte</h2>
    ${t.length ? `<ol class="fonte-podium">${t.map((e) => d(e, !0)).join("")}</ol>` : "<p>Aucune série classée sur cette période.</p>"}
  </div>
  ${e.length ? `<div class="fonte-list"><h3>Rang <span>XP de la période</span></h3>
    <ol>${e.map((e) => d(e, !1)).join("")}</ol></div>` : ""}
  ${n?.regions ? `<h3>Mes régions <span>${l("icons/xp_orb", 32)} ${s(n.total)} XP cumulés</span></h3>
    <div class="fonte-regions">${Object.entries(a).map(([e, t], r) => `
      <div class="fonte-${e}">${l("region_" + e, 160)}<span>${t}<b>${s(n.regions[r])} XP</b></span></div>`).join("")}</div>
    <small>Les bonus de séance et de semaine comptent uniquement dans le cumul et le classement.</small>` : ""}`;
}
async function p(e, t) {
	let n = e.querySelector("[data-fonte-nav]"), r = e.querySelector("[data-fonte-panel]"), i, a = !1, o = "week", s = 0;
	try {
		i = await t.mode();
	} catch {
		if (!n.isConnected) return;
		n.innerHTML = "<small role=\"status\">Mode RPG indisponible pour le moment.</small> <button type=\"button\">Réessayer</button>", n.querySelector("button").onclick = () => {
			n.replaceChildren(), p(e, t);
		};
		return;
	}
	if (!i?.enabled || !n.isConnected) return;
	r.addEventListener("error", (e) => {
		let t = e.target;
		t.tagName === "IMG" && (t.closest(".fonte-avatar") && !t.src.endsWith("/avatar_default.png") ? (t.parentElement.querySelector("source")?.remove(), t.src = "/Coaching/fonte/assets/rpg/avatars/avatar_default.png") : (t.hidden = !0, t.parentElement?.classList.contains("fonte-avatar") && (t.parentElement.textContent = "GA")));
	}, !0);
	function c() {
		if (n.isConnected) {
			if (!i?.enabled) {
				e.classList.remove("fonte-open"), n.replaceChildren(), r.hidden = !0, r.replaceChildren();
				return;
			}
			e.classList.toggle("fonte-open", a), n.innerHTML = `<label class="fonte-switch">Mode RPG
      <input type="checkbox" role="switch" ${i.epoch ? "checked" : ""}></label>
      ${i.epoch ? `<div class="fonte-buttons">
        <button aria-pressed="${!a}">Classement</button>
        <button aria-pressed="${a}" data-kingdom>Royaume de la Fonte</button>
      </div>` : ""}
      ${i.epoch ? "" : "<small>Active le Royaume de la Fonte pour partager ton nom, ton niveau, ta classe et tes scores avec les membres participants.</small>"}
      <small role="status"></small>`, r.hidden = !a, a || (s++, r.replaceChildren());
		}
	}
	async function l(e = !1) {
		let n = ++s;
		e || (r.innerHTML = `<div class="fonte-buttons">
      <button data-period="week" aria-pressed="${o === "week"}">Semaine</button>
      <button data-period="season" aria-pressed="${o === "season"}">Saison</button></div>
      <div role="status">Lecture du classement…</div>`);
		let i = r.lastElementChild;
		try {
			let { data: e, error: r } = await t.board(o);
			if (r) throw r;
			if (s === n) {
				let t = JSON.stringify(e);
				i.lastRows !== t && (i.innerHTML = f(e)), i.lastRows = t;
			}
		} catch {
			if (s !== n) return;
			i.lastRows = null, i.innerHTML = "Classement indisponible. <button data-period=\"" + o + "\">Réessayer</button>";
		}
	}
	n.onchange = async (e) => {
		e.target.disabled = !0;
		let r = !1;
		try {
			i = await t.mode(e.target.checked), a = !1;
		} catch {
			r = !0;
		}
		c(), r && i?.enabled && (n.querySelector("[role=status]").textContent = "Connexion nécessaire pour modifier ton choix.");
	}, n.onclick = (e) => {
		let t = e.target.closest("button");
		t && (a = t.hasAttribute("data-kingdom"), c(), a && l());
	}, r.onclick = (e) => {
		let t = e.target.closest("[data-period]")?.dataset.period;
		t && (o = t, l());
	}, c();
	let u = () => {
		a && !document.hidden && e.isConnected && r.getClientRects().length && l(!0);
	}, d = setInterval(u, 45e3);
	document.addEventListener("visibilitychange", u), window.addEventListener("focus", u);
	let m = new MutationObserver(() => {
		n.isConnected || (clearInterval(d), window.removeEventListener("focus", u), document.removeEventListener("visibilitychange", u), m.disconnect());
	});
	m.observe(document.body, {
		childList: !0,
		subtree: !0
	});
}
//#endregion
//#region src/fonte-portal.js
function m(e, t) {
	let n;
	function r(i) {
		let a = i?.user?.id ?? null;
		if (n === a) return;
		if (n = a, t.classList.remove("fonte-open"), !a) {
			t.innerHTML = "<details class=\"fonte-login\">\n        <summary>Royaume de la Fonte · Connexion</summary>\n        <form>\n          <label>E-mail GA Coaching<input name=\"email\" type=\"email\" autocomplete=\"username\" required></label>\n          <label>Mot de passe<input name=\"password\" type=\"password\" autocomplete=\"current-password\" required></label>\n          <button type=\"submit\">Se connecter</button><small role=\"status\"></small>\n        </form></details>";
			let n = t.querySelector("form");
			n.onsubmit = async (t) => {
				t.preventDefault();
				let i = n.querySelector("button");
				i.disabled = !0;
				try {
					let { data: t, error: i } = await e.auth.signInWithPassword(Object.fromEntries(new FormData(n)));
					if (i || !t.session) throw i;
					r(t.session);
				} catch {
					n.querySelector("[role=status]").textContent = "Connexion impossible. Vérifie tes identifiants et ta connexion.";
				} finally {
					n.reset(), i.disabled = !1;
				}
			};
			return;
		}
		t.innerHTML = "<div class=\"fonte-session\">\n        <button type=\"button\">Se déconnecter</button><small role=\"status\"></small>\n      </div><div data-fonte-nav></div><div data-fonte-panel hidden></div>";
		let o = t.querySelector("button");
		o.onclick = async () => {
			o.disabled = !0;
			try {
				let { error: t } = await e.auth.signOut({ scope: "local" });
				if (t) throw t;
				r(null);
			} catch {
				o.nextElementSibling.textContent = "Déconnexion impossible. Réessaie.";
			} finally {
				o.disabled = !1;
			}
		}, p(t, {
			async mode(t = null) {
				let { data: n, error: r } = await e.rpc("fonte_mode", { p_enabled: t });
				if (r) throw r;
				return n;
			},
			board: (t) => e.rpc("fonte_board", { p_period: t })
		});
	}
	e.auth.onAuthStateChange((e, t) => r(t)), e.auth.getSession().then(({ data: e }) => {
		n === void 0 && r(e.session);
	});
}
//#endregion
export { m as attachFonte };
