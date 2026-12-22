import { c as e, l as t, n, r, t as i } from "./jsx-runtime-C1ISai2o.js";
// src/islands/rma-workflow-island.tsx
var a = t(), o = e(), s = i();
function c({ apiBase: e }) {
	let [t, i] = a.useState(""), [o, c] = a.useState("0"), [l, u] = a.useState("APPROVED"), [d, f] = a.useState(""), [p, m] = a.useState([]), [h, g] = a.useState(!1), [_, v] = a.useState(null), [y, b] = a.useState(!1);
	a.useEffect(() => {
		let e = async () => m(await r());
		return e(), window.addEventListener("auth:changed", e), () => window.removeEventListener("auth:changed", e);
	}, []);
	let x = p.includes("APPROVER");
	return /* @__PURE__ */ s.jsxs("form", {
		onSubmit: async function(r) {
			if (r.preventDefault(), b(!1), !/^\d+$/.test(t.trim()) || !/^\d+$/.test(o.trim())) b(!0), v("RMA ID and If-Match version must be positive integers.");
			else {
				g(!0), v("Submitting…");
				try {
					let r = new Headers({
						Accept: "application/json",
						"Content-Type": "application/json",
						"If-Match": o.trim(),
						"Idempotency-Key": crypto.randomUUID()
					});
					try {
						let e = await n();
						e && r.set("Authorization", `Bearer ${e}`);
					} catch {
						b(!0), v("Sign in first to update RMA status.");
						return;
					}
					let i = await fetch(`${e}/rmas/${encodeURIComponent(t.trim())}/status`, {
						method: "PATCH",
						headers: r,
						body: JSON.stringify({
							targetStatus: l,
							resolutionNote: d.trim() || void 0
						})
					});
					if (i.status === 401) {
						b(!0), v("401 Unauthorized: please sign in again.");
						return;
					}
					if (i.status === 403) {
						b(!0), v("403 Forbidden: APPROVER role required.");
						return;
					}
					if (i.status === 409) {
						b(!0), v("409 Conflict: Invalid transition or stale If-Match version.");
						return;
					}
					if (i.status === 429) {
						b(!0), v("429 Rate limited: please retry shortly.");
						return;
					}
					if (!i.ok) throw Error(`HTTP ${i.status}`);
					b(!1), v(`RMA #${t.trim()} updated to ${l}.`), window.dispatchEvent(new CustomEvent("rma:updated", { detail: {
						rmaId: t.trim(),
						targetStatus: l
					} }));
				} catch (e) {
					b(!0), v(`Error: ${e.message}`);
				} finally {
					g(!1);
				}
			}
		},
		className: "rma-workflow-island",
		style: {
			display: "grid",
			gap: "0.75rem",
			maxWidth: 420
		},
		children: [
			!x && /* @__PURE__ */ s.jsxs("p", {
				role: "status",
				children: [
					"UI hint: ",
					/* @__PURE__ */ s.jsx("code", { children: "APPROVER" }),
					" role claim not detected on current token (backend enforces RBAC)."
				]
			}),
			/* @__PURE__ */ s.jsx("input", {
				required: !0,
				inputMode: "numeric",
				value: t,
				onChange: (e) => i(e.target.value),
				placeholder: "RMA ID (e.g. 1)",
				"aria-label": "RMA ID"
			}),
			/* @__PURE__ */ s.jsx("input", {
				required: !0,
				inputMode: "numeric",
				value: o,
				onChange: (e) => c(e.target.value),
				placeholder: "If-Match version (e.g. 0)",
				"aria-label": "If-Match version"
			}),
			/* @__PURE__ */ s.jsxs("select", {
				value: l,
				onChange: (e) => u(e.target.value),
				"aria-label": "Target status",
				children: [
					/* @__PURE__ */ s.jsx("option", {
						value: "APPROVED",
						children: "APPROVED"
					}),
					/* @__PURE__ */ s.jsx("option", {
						value: "RECEIVED",
						children: "RECEIVED"
					}),
					/* @__PURE__ */ s.jsx("option", {
						value: "CREDITED",
						children: "CREDITED"
					}),
					/* @__PURE__ */ s.jsx("option", {
						value: "REJECTED",
						children: "REJECTED"
					})
				]
			}),
			/* @__PURE__ */ s.jsx("input", {
				value: d,
				onChange: (e) => f(e.target.value),
				placeholder: "Resolution note (optional)",
				"aria-label": "Resolution note"
			}),
			/* @__PURE__ */ s.jsx("button", {
				type: "submit",
				disabled: h,
				children: h ? "Updating…" : "Update RMA Status"
			}),
			_ && /* @__PURE__ */ s.jsx("p", {
				role: y ? "alert" : "status",
				"aria-live": "polite",
				children: _
			})
		]
	});
}
function l(e) {
	let t = e.dataset.apiBase || "http://localhost:8081/api/v1";
	o.createRoot(e).render(/* @__PURE__ */ s.jsx(c, { apiBase: t }));
}
export { l as mountRmaWorkflow };
