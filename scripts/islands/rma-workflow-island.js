import { c as e, l as t, n, r, t as i } from "./jsx-runtime-C1ISai2o.js";
// src/islands/rma-workflow-island.tsx
var a = t(), o = e(), s = i(), c = [
	"DEFECTIVE_ON_ARRIVAL",
	"WRONG_PART_SHIPPED",
	"DAMAGED_IN_TRANSIT",
	"OVERSTOCK_RETURN",
	"WARRANTY_REPLACEMENT"
], l = {
	REQUESTED: [{
		target: "APPROVED",
		label: "Approve"
	}, {
		target: "REJECTED",
		label: "Reject"
	}],
	APPROVED: [{
		target: "RECEIVED",
		label: "Mark Received"
	}, {
		target: "REJECTED",
		label: "Reject"
	}],
	RECEIVED: [{
		target: "CREDITED",
		label: "Credit"
	}, {
		target: "REJECTED",
		label: "Reject"
	}],
	CREDITED: [],
	REJECTED: []
}, u = {
	REQUESTED: "pill-stage-requested",
	APPROVED: "pill-stage-approved",
	RECEIVED: "pill-stage-received",
	CREDITED: "pill-stage-credited",
	REJECTED: "pill-stage-rejected"
};
function d({ apiBase: e }) {
	let [t, i] = a.useState([]), [o, d] = a.useState([]), [f, p] = a.useState(""), [m, h] = a.useState(""), [g, _] = a.useState(c[0]), [v, y] = a.useState(""), [b, x] = a.useState([]), [S, C] = a.useState(!0), [w, T] = a.useState(null), [E, D] = a.useState(null), [O, k] = a.useState(!1), A = a.useCallback(async (e = !1, t) => {
		let r = new Headers({ Accept: "application/json" });
		e && r.set("Content-Type", "application/json");
		let i = await n();
		return i && r.set("Authorization", `Bearer ${i}`), t && Object.entries(t).forEach(([e, t]) => r.set(e, t)), r;
	}, []), j = a.useCallback(async (t = f) => {
		C(!0);
		try {
			let n = await A(!1), r = t ? `${e}/rmas?status=${encodeURIComponent(t)}` : `${e}/rmas`, [a, o] = await Promise.all([fetch(r, { headers: n }), fetch(`${e}/rmas/eligible-items`, { headers: n })]);
			if (a.status === 401 || o.status === 401) {
				k(!0), D("Sign in first to view and manage RMAs."), i([]), d([]);
				return;
			}
			if (!a.ok) throw Error(`RMAs HTTP ${a.status}`);
			if (!o.ok) throw Error(`Orders HTTP ${o.status}`);
			let s = await a.json(), c = await o.json();
			i(Array.isArray(s) ? s : []), d(Array.isArray(c) ? c : []);
		} catch (e) {
			k(!0), D(`Unable to load RMA queue (${e.message}).`);
		} finally {
			C(!1);
		}
	}, [
		e,
		A,
		m,
		f
	]);
	a.useEffect(() => {
		let e = async () => {
			x(await r()), await j();
		}, t = () => {
			j();
		};
		return e(), window.addEventListener("auth:changed", e), window.addEventListener("requisition:created", t), () => {
			window.removeEventListener("auth:changed", e), window.removeEventListener("requisition:created", t);
		};
	}, [j]);
	let M = b.includes("APPROVER") || b.includes("ADMIN");
	async function N(t, n) {
		T(t.id), k(!1), D(`Updating ${t.rmaNumber} to ${n}…`);
		try {
			let r = await A(!0, {
				"If-Match": String(t.version),
				"Idempotency-Key": crypto.randomUUID()
			}), i = await fetch(`${e}/rmas/${t.id}/status`, {
				method: "PATCH",
				headers: r,
				body: JSON.stringify({
					targetStatus: n,
					resolutionNote: `Updated to ${n} via RMA queue`
				})
			});
			if (i.status === 401) throw Error("401 Unauthorized: please sign in again.");
			if (i.status === 403) throw Error("403 Forbidden: APPROVER role required.");
			if (i.status === 409) throw Error("409 Conflict: status changed elsewhere—refreshing list.");
			if (!i.ok) throw Error(`HTTP ${i.status}`);
			k(!1), D(`${t.rmaNumber} updated to ${n}.`), window.dispatchEvent(new CustomEvent("rma:updated", { detail: {
				rmaId: String(t.id),
				targetStatus: n
			} })), await j(f);
		} catch (e) {
			k(!0), D(e.message), e.message.includes("409") && await j(f);
		} finally {
			T(null);
		}
	}
	return /* @__PURE__ */ s.jsxs("div", {
		className: "rma-workflow-island",
		children: [
			!M && /* @__PURE__ */ s.jsxs("p", {
				role: "status",
				children: [
					"UI hint: ",
					/* @__PURE__ */ s.jsx("code", { children: "APPROVER" }),
					" role claim not detected on your token — you can view the queue, and the backend enforces RBAC on updates."
				]
			}),
			/* @__PURE__ */ s.jsxs("form", {
				onSubmit: async function(t) {
					if (t.preventDefault(), !m) k(!0), D("Submit a requisition from the Allocation Cart first so there is an order item to return.");
					else {
						T("create"), k(!1), D("Creating RMA request…");
						try {
							let t = await A(!0, { "Idempotency-Key": crypto.randomUUID() }), n = await fetch(`${e}/rmas`, {
								method: "POST",
								headers: t,
								body: JSON.stringify({
									requisitionItemId: Number(m),
									reasonCode: g,
									resolutionNote: v.trim() || void 0
								})
							});
							if (n.status === 401) throw Error("401 Unauthorized: please sign in again.");
							if (n.status === 403) throw Error("403 Forbidden: BUYER, APPROVER, or ADMIN role required.");
							if (!n.ok) throw Error(`HTTP ${n.status}`);
							let r = await n.json();
							h(""), y(""), k(!1), D(`Created ${r.rmaNumber} for ${r.sku} (status: ${r.status}).`), await j(f);
						} catch (e) {
							k(!0), D(`Create failed (${e.message}).`);
						} finally {
							T(null);
						}
					}
				},
				className: "rma-create-form",
				children: [
					/* @__PURE__ */ s.jsxs("div", {
						className: "rma-field",
						children: [/* @__PURE__ */ s.jsx("label", {
							htmlFor: "rma-order-item",
							children: "Requisition Item"
						}), /* @__PURE__ */ s.jsxs("select", {
							id: "rma-order-item",
							value: m,
							onChange: (e) => h(e.target.value),
							disabled: o.length === 0 || w === "create",
							children: [o.length === 0 ? /* @__PURE__ */ s.jsx("option", {
								value: "",
								children: "No submitted orders yet"
							}) : /* @__PURE__ */ s.jsx("option", {
								value: "",
								children: "Select a requisition item…"
							}), o.map((e) => /* @__PURE__ */ s.jsxs("option", {
								value: e.requisitionItemId,
								children: [
									"REQ #",
									e.requisitionId,
									" — ",
									e.sku,
									" (",
									e.partName,
									") × ",
									e.qty
								]
							}, e.requisitionItemId))]
						})]
					}),
					/* @__PURE__ */ s.jsxs("div", {
						className: "rma-field",
						children: [/* @__PURE__ */ s.jsx("label", {
							htmlFor: "rma-reason",
							children: "Reason Code"
						}), /* @__PURE__ */ s.jsx("select", {
							id: "rma-reason",
							value: g,
							onChange: (e) => _(e.target.value),
							disabled: w === "create",
							children: c.map((e) => /* @__PURE__ */ s.jsx("option", {
								value: e,
								children: e
							}, e))
						})]
					}),
					/* @__PURE__ */ s.jsxs("div", {
						className: "rma-field",
						children: [/* @__PURE__ */ s.jsx("label", {
							htmlFor: "rma-create-note",
							children: "Note (optional)"
						}), /* @__PURE__ */ s.jsx("input", {
							id: "rma-create-note",
							value: v,
							onChange: (e) => y(e.target.value),
							placeholder: "Inspection or return details",
							disabled: w === "create"
						})]
					}),
					/* @__PURE__ */ s.jsx("button", {
						type: "submit",
						className: "rma-submit-btn",
						disabled: w === "create" || !m,
						children: w === "create" ? "Creating…" : "Create RMA"
					})
				]
			}),
			/* @__PURE__ */ s.jsxs("div", {
				className: "rma-toolbar",
				children: [/* @__PURE__ */ s.jsx("div", {
					className: "rma-filter-group",
					children: [
						"",
						"REQUESTED",
						"APPROVED",
						"RECEIVED",
						"CREDITED",
						"REJECTED"
					].map((e) => /* @__PURE__ */ s.jsx("button", {
						type: "button",
						className: `rma-filter-btn${f === e ? " is-active" : ""}`,
						onClick: () => {
							p(e), j(e);
						},
						children: e || "All"
					}, e || "ALL"))
				}), /* @__PURE__ */ s.jsx("button", {
					type: "button",
					className: "rma-refresh-btn",
					onClick: () => j(f),
					disabled: S,
					children: S ? "Refreshing…" : "Refresh"
				})]
			}),
			E && /* @__PURE__ */ s.jsx("p", {
				role: O ? "alert" : "status",
				"aria-live": "polite",
				className: "rma-message",
				children: E
			}),
			/* @__PURE__ */ s.jsx("div", {
				className: "data-table-wrapper",
				children: /* @__PURE__ */ s.jsxs("table", {
					className: "data-table",
					children: [/* @__PURE__ */ s.jsx("thead", { children: /* @__PURE__ */ s.jsxs("tr", { children: [
						/* @__PURE__ */ s.jsx("th", { children: "RMA #" }),
						/* @__PURE__ */ s.jsx("th", { children: "Part" }),
						/* @__PURE__ */ s.jsx("th", { children: "Reason" }),
						/* @__PURE__ */ s.jsx("th", { children: "Status" }),
						/* @__PURE__ */ s.jsx("th", { children: "Ver" }),
						/* @__PURE__ */ s.jsx("th", { children: "Actions" })
					] }) }), /* @__PURE__ */ s.jsxs("tbody", { children: [
						S && /* @__PURE__ */ s.jsx("tr", { children: /* @__PURE__ */ s.jsx("td", {
							colSpan: 6,
							children: "Loading RMA queue…"
						}) }),
						!S && t.length === 0 && /* @__PURE__ */ s.jsx("tr", { children: /* @__PURE__ */ s.jsx("td", {
							colSpan: 6,
							children: "No RMAs found. Use the form above to submit a return from an existing requisition."
						}) }),
						!S && t.map((e) => {
							let t = l[e.status] ?? [];
							return /* @__PURE__ */ s.jsxs("tr", { children: [
								/* @__PURE__ */ s.jsx("td", { children: /* @__PURE__ */ s.jsx("code", {
									className: "pill pill-code",
									children: e.rmaNumber
								}) }),
								/* @__PURE__ */ s.jsxs("td", { children: [/* @__PURE__ */ s.jsx("strong", { children: e.sku }), /* @__PURE__ */ s.jsxs("div", {
									className: "rma-part-sub",
									children: [
										e.partName,
										" (×",
										e.qty,
										") · REQ #",
										e.requisitionId
									]
								})] }),
								/* @__PURE__ */ s.jsx("td", { children: /* @__PURE__ */ s.jsx("code", {
									className: "pill pill-code",
									children: e.reasonCode
								}) }),
								/* @__PURE__ */ s.jsx("td", { children: /* @__PURE__ */ s.jsx("span", {
									className: `pill pill-stage ${u[e.status]}`,
									children: e.status
								}) }),
								/* @__PURE__ */ s.jsx("td", { children: e.version }),
								/* @__PURE__ */ s.jsx("td", { children: t.length === 0 ? /* @__PURE__ */ s.jsx("span", {
									className: "rma-completed",
									children: "Completed"
								}) : /* @__PURE__ */ s.jsx("div", {
									className: "rma-action-group",
									children: t.map((t) => /* @__PURE__ */ s.jsx("button", {
										type: "button",
										className: `rma-action-btn${t.target === "REJECTED" ? " is-danger" : ""}`,
										disabled: w === e.id,
										onClick: () => N(e, t.target),
										children: t.label
									}, t.target))
								}) })
							] }, e.id);
						})
					] })]
				})
			})
		]
	});
}
function f(e) {
	let t = e.dataset.apiBase || "http://localhost:8081/api/v1";
	o.createRoot(e).render(/* @__PURE__ */ s.jsx(d, { apiBase: t }));
}
export { f as mountRmaWorkflow };
