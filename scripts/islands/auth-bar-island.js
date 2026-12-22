import { a as e, c as t, i as n, l as r, n as i, o as a, r as o, s, t as c } from "./jsx-runtime-C1ISai2o.js";
// src/islands/AuthBar.tsx
var l = t(), u = r(), d = c();
function f({ onAuthChange: t }) {
	let [r, c] = u.useState(null), [l, f] = u.useState([]), [p, m] = u.useState(""), [h, g] = u.useState(""), [_, v] = u.useState(null), [y, b] = u.useState(!1);
	return u.useEffect(() => (window.__PORTAL_AUTH__ = {
		getIdToken: i,
		getUserRoles: o
	}, s(async (e) => {
		c(e);
		let n = e ? await o() : [];
		f(n), t?.(e), window.dispatchEvent(new CustomEvent("auth:changed", { detail: {
			user: e,
			roles: n
		} }));
	})), [t]), r ? /* @__PURE__ */ d.jsxs("div", {
		className: "auth-bar",
		"aria-live": "polite",
		children: [/* @__PURE__ */ d.jsxs("span", { children: [
			r.email,
			" ",
			l.length > 0 ? `(${l.join(", ")})` : "(no role claim)"
		] }), /* @__PURE__ */ d.jsx("button", {
			type: "button",
			onClick: () => a(),
			children: "Sign out"
		})]
	}) : /* @__PURE__ */ d.jsxs("form", {
		className: "auth-bar",
		onSubmit: async function(e) {
			e.preventDefault(), v(null), b(!0);
			try {
				await n(p, h), g("");
			} catch (e) {
				v(e instanceof Error ? e.message : "Sign-in failed");
			} finally {
				b(!1);
			}
		},
		children: [
			/* @__PURE__ */ d.jsx("input", {
				type: "email",
				placeholder: "Email",
				autoComplete: "username",
				value: p,
				onChange: (e) => m(e.target.value),
				required: !0
			}),
			/* @__PURE__ */ d.jsx("input", {
				type: "password",
				placeholder: "Password",
				autoComplete: "current-password",
				value: h,
				onChange: (e) => g(e.target.value),
				required: !0
			}),
			/* @__PURE__ */ d.jsx("button", {
				type: "submit",
				disabled: y,
				children: "Sign in"
			}),
			/* @__PURE__ */ d.jsx("button", {
				type: "button",
				disabled: y,
				onClick: async function() {
					v(null), b(!0);
					try {
						await e();
					} catch (e) {
						v(e instanceof Error ? e.message : "Google sign-in failed");
					} finally {
						b(!1);
					}
				},
				children: "Google"
			}),
			_ && /* @__PURE__ */ d.jsx("span", {
				role: "alert",
				children: _
			})
		]
	});
}
// src/islands/auth-bar-island.tsx
function p(e) {
	l.createRoot(e).render(/* @__PURE__ */ d.jsx(f, {}));
}
export { p as mountAuthBar };
