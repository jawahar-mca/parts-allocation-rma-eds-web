import { c as e, l as t, n, t as r } from "./jsx-runtime-C1ISai2o.js";
// src/events/portal-events.ts
var i = t(), a = e(), o = {
	ADD_TO_CART: "parts:add-to-cart",
	RMA_UPDATED: "rma:updated"
}, s = r();
function c({ apiBase: e }) {
	let [t, r] = i.useState(""), [a, c] = i.useState(""), [l, u] = i.useState(0), [d, f] = i.useState([]), [p, m] = i.useState(!0), [h, g] = i.useState(null);
	return i.useEffect(() => {
		let e = window.setTimeout(() => c(t.trim()), 250);
		return () => window.clearTimeout(e);
	}, [t]), i.useEffect(() => {
		let e = () => u((e) => e + 1);
		return window.addEventListener("auth:changed", e), () => window.removeEventListener("auth:changed", e);
	}, []), i.useEffect(() => {
		let t = new AbortController();
		return m(!0), g(null), (async () => {
			try {
				let r = new Headers({ Accept: "application/json" });
				try {
					let e = await n();
					e && r.set("Authorization", `Bearer ${e}`);
				} catch {}
				let i = new URLSearchParams({
					page: "0",
					size: "20"
				});
				a && i.set("query", a);
				let o = await fetch(`${e}/parts?${i.toString()}`, {
					signal: t.signal,
					headers: r
				});
				if (o.status === 401) throw Error("401 Unauthorized — sign in to load parts.");
				if (o.status === 403) throw Error("403 Forbidden — insufficient role.");
				if (o.status === 429) throw Error("429 Rate limited — please retry shortly.");
				if (!o.ok) throw Error(`HTTP ${o.status}`);
				let s = await o.json();
				f(Array.isArray(s?.content) ? s.content : []);
			} catch (e) {
				e.name !== "AbortError" && g(e.message);
			} finally {
				t.signal.aborted || m(!1);
			}
		})(), () => t.abort();
	}, [
		e,
		a,
		l
	]), /* @__PURE__ */ s.jsxs("section", {
		className: "parts-catalog-island",
		"aria-busy": p,
		children: [
			/* @__PURE__ */ s.jsx("div", {
				style: {
					display: "flex",
					gap: "0.5rem",
					marginBottom: "1rem"
				},
				children: /* @__PURE__ */ s.jsx("input", {
					type: "search",
					value: t,
					onChange: (e) => r(e.target.value),
					placeholder: "Search SKU or part name...",
					"aria-label": "Search parts",
					style: {
						flex: 1,
						padding: "0.5rem",
						borderRadius: 6,
						border: "1px solid #cbd5e1"
					}
				})
			}),
			p && /* @__PURE__ */ s.jsx("p", { children: "Loading parts catalog…" }),
			h && /* @__PURE__ */ s.jsxs("p", {
				role: "alert",
				children: [
					"Unable to load parts (",
					h,
					")"
				]
			}),
			!p && !h && d.length === 0 && /* @__PURE__ */ s.jsx("p", { children: "No matching parts found." }),
			!p && !h && d.length > 0 && /* @__PURE__ */ s.jsxs("table", {
				style: {
					width: "100%",
					borderCollapse: "collapse"
				},
				children: [/* @__PURE__ */ s.jsx("thead", { children: /* @__PURE__ */ s.jsxs("tr", { children: [
					/* @__PURE__ */ s.jsx("th", {
						align: "left",
						children: "SKU"
					}),
					/* @__PURE__ */ s.jsx("th", {
						align: "left",
						children: "Name"
					}),
					/* @__PURE__ */ s.jsx("th", {
						align: "left",
						children: "Category"
					}),
					/* @__PURE__ */ s.jsx("th", {
						align: "right",
						children: "Unit Price"
					}),
					/* @__PURE__ */ s.jsx("th", {
						align: "right",
						children: "Action"
					})
				] }) }), /* @__PURE__ */ s.jsx("tbody", { children: d.map((e) => /* @__PURE__ */ s.jsxs("tr", {
					style: { borderTop: "1px solid #e2e8f0" },
					children: [
						/* @__PURE__ */ s.jsx("td", { children: /* @__PURE__ */ s.jsx("code", { children: e.sku }) }),
						/* @__PURE__ */ s.jsx("td", { children: e.name }),
						/* @__PURE__ */ s.jsx("td", { children: e.category }),
						/* @__PURE__ */ s.jsxs("td", {
							align: "right",
							children: ["$", Number(e.unitPrice).toFixed(2)]
						}),
						/* @__PURE__ */ s.jsx("td", {
							align: "right",
							children: /* @__PURE__ */ s.jsx("button", {
								type: "button",
								onClick: () => function(e) {
									window.dispatchEvent(new CustomEvent(o.ADD_TO_CART, { detail: e }));
								}({
									sku: e.sku,
									name: e.name,
									unitPrice: e.unitPrice
								}),
								children: "Add to Cart"
							})
						})
					]
				}, e.id)) })]
			})
		]
	});
}
function l(e) {
	let t = e.dataset.apiBase || "http://localhost:8081/api/v1";
	a.createRoot(e).render(/* @__PURE__ */ s.jsx(c, { apiBase: t }));
}
export { l as mountPartsCatalog };
